# wmdl

> 下载 & 保存的小工具：从 URL 下载文件并保存到指定目录，自动创建目录、处理同名文件。

## 特性

- 基于 [axios](https://github.com/axios/axios) 下载（已从废弃的 request 迁移），支持超时与重试
- 自动递归创建下载目录
- 文件名安全清洗：仅保留 `basename`，校验最终写入路径不逃逸下载目录
- 仅允许 `http:` / `https:` 协议，重定向同样受限（最多 5 次）
- 同名文件检测：已下载过同名文件时抛出错误，避免重复下载

## 安装

```bash
npm install wmdl --save
```

## 用法

```javascript
const { wmdl } = require('wmdl');

// 下载到指定目录，文件名从 URL 末尾推断
await wmdl('https://example.com/files/photo.jpg', './downloads');

// 指定文件名
await wmdl('https://example.com/files/photo.jpg', './downloads', {
  filename: 'cover.jpg',
});

// downloadPath 直接带文件名时，可省略 options.filename
await wmdl('https://example.com/files/photo.jpg', './downloads/cover.jpg');

// 第二个参数也可以直接传 options 对象
await wmdl('https://example.com/files/photo.jpg', {
  downloadPath: './downloads',
  filename: 'cover.jpg',
  timeout: 10000,
  retry: 3,
});
```

### `wmdl(uri, downloadPath?, options?)`

| 参数 | 类型 | 说明 |
|------|------|------|
| `uri` | `string` | 下载地址，必填，仅支持 `http:` / `https:` |
| `downloadPath` | `string` | 下载目录（相对路径基于 `process.cwd()` 解析），默认当前工作目录；若带扩展名则视为文件路径 |
| `options` | `object` | 见下表；也可作为第二个参数传入（此时需包含 `downloadPath`） |

### options

| 选项 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `filename` | `string` | 从 `downloadPath` 或 URL 末尾推断 | 保存的文件名；无法推断时抛出 `missing filename` |
| `downloadPath` | `string` | `process.cwd()` | 下载目录（第二参数为对象时使用） |
| `timeout` | `number` | `5000` | 单次请求超时时间（ms） |
| `retry` | `number` | `5` | 下载失败重试次数（传 0 时内部回退为 5） |
| `renameSameFile` | `boolean` | `true` | 保存阶段遇到同名文件时自动重命名为 `name(0).ext`、`name(1).ext`…；为 `false` 时抛出错误 |

## 行为说明

- **同名文件**：下载前若目标路径已存在同名文件，直接抛出 `same file has been downloaded.`，不会发起下载。
- **非 2xx 响应**：与旧 request 实现保持一致，非 2xx 不视为错误，仍会保存响应体，请自行确认 URL 有效。
- **目录创建**：下载目录不存在时自动逐级创建；路径上存在同名文件时抛出 `same name file existed.`。

## 安全注意事项（近期安全修复）

- **文件名清洗与路径校验**：`filename` 会经 `path.basename` 清洗，去除路径分隔符与 `../`；最终写入路径必须位于下载目录内，否则抛出 `illegal filename` / `illegal filename: path escape detected`。传入 `../../etc/passwd` 之类的文件名不会再逃逸目录写入。
- **协议限制**：仅允许 `http:` / `https:`，`file:` 等协议直接拒绝（防止本地文件读取 / SSRF）；重定向最多 5 次，且每次重定向的目标协议同样只允许 `http:` / `https:`（修复 request 的跨协议重定向风险，CVE-2023-28155）。
- 尽管有以上防护，仍建议只下载可信来源的 URL，并对保存目录做好权限隔离。

## License

ISC