const jose = require('jose');

// 从 Base64 还原回原本带有换行和头尾的 PEM 格式
const PRIVATE_KEY_PEM = Buffer.from(process.env.QWEATHER_PRIVATE_KEY, 'base64').toString('utf-8');

exports.main = async (event, context) => {
  try {
    // 导入 EdDSA 私钥
    const privateKey = await jose.importPKCS8(PRIVATE_KEY_PEM, 'EdDSA');

    const now = Math.floor(Date.now() / 1000);

    // 生成符合和风天气规范的 JWT
    const token = await new jose.SignJWT({ 
        sub: '2C2ER5RW6B' // 项目 ID
      })
      .setProtectedHeader({ 
        alg: 'EdDSA', 
        kid: 'T4WMKNQGP6' // 凭据 ID
      })
      .setIssuedAt(now - 30)           
      .setExpirationTime(now + 15 * 60) 
      .sign(privateKey);

    return { jwt: token };
  } catch (e) {
    return { error: 'JWT生成失败: ' + e.message };
  }
};