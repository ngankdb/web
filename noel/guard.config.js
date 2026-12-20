export default {
  // Đặt false khi build bản production để kích hoạt toàn bộ lớp bảo vệ
  devMode: false,

  // Danh sách tên miền hợp lệ được phép chạy trang web
  allowedDomains: [
    'tenmiencuaban.com',
    'www.tenmiencuaban.com',
    'localhost',
    '127.0.0.1'
  ],

  // Cho phép mở trực tiếp file:// trên máy khi test
  allowLocalFile: false,

  // Danh sách origin được phép nhúng trang qua iframe (để rỗng = cấm hoàn toàn)
  allowIframeOrigins: [],

  // Bật/tắt từng lớp bảo vệ runtime
  enableDomainLock: true,
  enableAntiIframe: true,
  enableDevtoolsGuard: true,
  devtoolsCheckIntervalMs: 1500,
  devtoolsSizeThreshold: 170,

  // Cấu hình obfuscation tách riêng để giữ 60fps cho WebGL/Three.js
  obfuscation: {
    // Mức bảo vệ mạnh cho logic, âm thanh, jumpscare, guard
    standard: {
      compact: true,
      controlFlowFlattening: true,
      controlFlowFlatteningThreshold: 0.45,
      deadCodeInjection: false,
      debugProtection: false,
      disableConsoleOutput: true,
      identifierNamesGenerator: 'hexadecimal',
      renameGlobals: false,
      selfDefending: true,
      simplify: true,
      splitStrings: true,
      splitStringsChunkLength: 8,
      stringArray: true,
      stringArrayEncoding: ['base64'],
      stringArrayThreshold: 0.85,
      unicodeEscapeSequence: false
    },
    // Mức nhẹ cho scene3d.js (không bật controlFlowFlattening để vòng lặp tick() luôn 60fps trên mobile)
    webglSafe: {
      compact: true,
      controlFlowFlattening: false,
      deadCodeInjection: false,
      debugProtection: false,
      disableConsoleOutput: true,
      identifierNamesGenerator: 'hexadecimal',
      renameGlobals: false,
      selfDefending: true,
      simplify: true,
      splitStrings: false,
      stringArray: true,
      stringArrayEncoding: ['base64'],
      stringArrayThreshold: 0.75,
      unicodeEscapeSequence: false
    }
  }
};
