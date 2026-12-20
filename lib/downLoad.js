/**
 * @Author: maple
 * @Date: 2022-06-17 11:39:08
 * @LastEditors: maple
 * @LastEditTime: 2022-06-17 12:53:01
 */
const async = require('async');
// request 已废弃（CVE-2023-28155 跨协议重定向风险），迁移到 axios
const axios = require('axios');

const ALLOWED_PROTOCOLS = ['http:', 'https:'];

const down = function (url, timeout, callback) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch (err) {
    return callback(new Error('invalid url'));
  }

  // 仅允许 http/https 协议，防止 file: 等协议造成本地文件读取/SSRF
  if (!ALLOWED_PROTOCOLS.includes(parsed.protocol)) {
    return callback(new Error('unsupported protocol: ' + parsed.protocol));
  }

  axios({
    method: 'GET',
    url,
    responseType: 'arraybuffer',
    timeout,
    // 限制重定向次数，且每次重定向仅允许 http/https 协议
    maxRedirects: 5,
    beforeRedirect: (options) => {
      if (!ALLOWED_PROTOCOLS.includes(options.protocol)) {
        throw new Error('unsupported redirect protocol: ' + options.protocol);
      }
    },
    // 与旧 request 行为保持一致：非 2xx 不视为错误，仍返回响应体
    validateStatus: () => true,
    // 保持与旧实现一致的 gzip 解压行为（axios node 端默认自动解压）
    decompress: true
  })
    .then(function (response) {
      return callback(undefined, Buffer.from(response.data));
    })
    .catch(function (err) {
      return callback(err);
    });
};

const download = function (url, params, callback) {
  const retry = params.retry || 5;
  async.retry(retry, down.bind(null, url, params.timeout || 5000), callback);
};

exports.down = download;