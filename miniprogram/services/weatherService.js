
//手动封装 Promise 异步
function getLocation(options) {
    return new Promise((resolve,reject)=>{
        wx.getLocation({...options,success:resolve,fail:reject})
    });
}

const weatherService={

    data:{
      geoInfo:{
        longitude:0,
        latitude:0
      },
      weatherInfo:null,
      sportAdvice:null
    },

  async getWeatherInfo(){
    //城市 温度 运动建议 天气
    //1.拿到经纬度信息
    
    try{
      //1.获取位置数据
      const {latitude,longitude} = await this.getGeo(); 
      const jwt = await this.getJwtoken();
      const weather = await this.getWeather(jwt,latitude,longitude);
      const sports = await this.getSportsAdvice(jwt,latitude,longitude);
      const city = await this.getCity(jwt,latitude,longitude);
      console.log('可能要返回的：',city.location[0]);

      //返回数据
      return {
        advice: sports.text, // "运动指数：较适宜运动"
        weather:weather.text,
        temperature:weather.temp,
        windscale:weather.windScale,
        humidity:weather.humidity,
        pressure:weather.pressure,
        windDir:weather.windDir,
        city:city.location[0]
      };
    }catch (err) {
      console.error('统一数据获取失败', err);
      throw new Error('天气数据加载失败，请重试');
    }
  },


  getGeo(){
    const that = this;
    return getLocation({type: 'wgs84'})
      .then(res=>
        {
          console.log("📍 经纬度已获取:", res.latitude, res.longitude);
          return {latitude:res.latitude,longitude:res.longitude};
        })
      .catch(err=>{
        console.error("❌ 定位失败:", err);
        that.useDefaultLocation(); // 使用备用位置
        throw err;// 抛出错误，让 getWeatherInfo 捕获
      })
  },
  useDefaultLocation() {
    this.data.geoInfo = { 
      latitude: 39.9042,  // 北京
      longitude: 116.4074 
    };
  },
  // 获取天气数据的函数
  getJwtoken() {
    return new Promise((resolve,reject)=>{
          // 调用云函数获取jwt
      wx.cloud.callFunction({
        name: 'qweather-jwt', // 获取jwt
        success: res => {
          if (res.result && res.result.jwt) {
            // 拿到 JWT 后 返回jwt
            resolve(res.result.jwt);
          } else {
            console.error('云函数未返回有效的JWT:', res.result);
          }
        },
        fail: err => {
          console.error('云函数调用失败:', err);
          reject(err);
        }
      });
    });
    
  },
/**
 * 获取实时天气
 * @param {*} jwtToken 
 */
  getWeather(jwtToken,latitude,longitude){

    return new Promise((resolve,reject)=>{
         //判断一下数据是否可用
    if(latitude === 0 && longitude === 0)
    {
      console.error("经纬度未获取");
      reject(new Error('无效的经纬度'));
      return ;
    }
    //两位小数 符合API调用方式
    const formatedLat = latitude.toFixed(2);
    const formatedLon = longitude.toFixed(2);

    //拼接为合适的location
    const llocation = `${formatedLon},${formatedLat}`;

    //调用天气API
    wx.request({
      url:'https://nc5u9xjax3.re.qweatherapi.com/v7/weather/now',

      method:'GET',
      //请求负载，经纬度方式 经度，纬度
      data:{
        location:llocation
      },
      header:{
        'Authorization':'Bearer '+ jwtToken
      },

      success(res) {
        // 和风天气接口返回 200 说明成功
        if (res.statusCode === 200) {
          
          // 可使用 this.setData() 把数据渲染到 wxml 页面上
          const nowData = res.data.now; 
          // 如：that.setData({ weatherNow: res.data.now })
          if(nowData){
            console.log('天气数据获取成功！！', res.data);
            resolve(nowData);
          }else{
            reject(new Error('API返回数据格式异常'));
          }
        } else {
          console.error('和风天气接口报错，状态码：', res.statusCode, res.data);
          reject(new Error('API请求失败: ' + (res.data.code || res.statusCode)));
        }
      },
      fail(err) {
        console.error('网络请求失败（可能是没有配置合法域名）：', err);
        reject(err);
      }
    });
    });
   

  },
  /**
   * 获取当前的运动建议
   * @param {*} jwtToken 
   */
// services/weatherService.js
getSportsAdvice(jwtToken, latitude, longitude) {
  // 1. 返回一个 Promise 对象
  return new Promise((resolve, reject) => {
    if (latitude === 0 && longitude === 0) {
      reject(new Error('无效的经纬度'));
      return;
    }

    const location = `${longitude.toFixed(2)},${latitude.toFixed(2)}`;

    wx.request({
      url: 'https://nc5u9xjax3.re.qweatherapi.com/v7/indices/1d',
      method: 'GET',
      data: {
        location: location,
        type: '1' // 1 代表运动指数
      },
      header: {
        'Authorization': 'Bearer ' + jwtToken
      },
      success(res) {
        if (res.statusCode === 200 && res.data.daily && res.data.daily.length > 0) {
          const sportsData = res.data.daily[0];
          console.log('运动指数获取成功：', sportsData);
          
          // 2. 成功时 resolve 数据
          resolve(sportsData);
          console.log('SportData:',sportsData);
        } else {
          // 3. API 返回数据异常时 reject
          reject(new Error('API 返回数据异常: ' + res.data.code));
        }
      },
      fail(err) {
        console.error('获取运动指数失败：', err);
        // 4. 网络请求失败时 reject
        reject(err);
      }
    });
  });
},

  //经纬度查询城市
  async getCity(jwt,latitude,longitude){
    return new Promise((resolve,reject)=>{
      //构造位置
      const location = `${longitude.toFixed(2)},${latitude.toFixed(2)}`;
      //发起微信请求
      wx.request({
        //url
        url:'https://nc5u9xjax3.re.qweatherapi.com/geo/v2/city/lookup',
        method:'GET',
        data:{
          location:location
        },
        header:{
          'Authorization': 'Bearer '+ jwt  //注意Bearer后面要有空格
        },
        success(res){
          console.log('反查城市结果：',res);
          resolve(res.data);
        },
        fail(err){
          console.log("城市反查失败",err);
          reject(err);
        }
      });

    });
  }
}

module.exports = weatherService;



/* 实时天气格式
{
  "code": "200",
  "updateTime": "2020-06-30T22:00+08:00",
  "fxLink": "http://hfx.link/2ax1",
  "now": {
    "obsTime": "2020-06-30T21:40+08:00",
    "temp": "24",
    "feelsLike": "26",
    "icon": "101",
    "text": "多云",
    "wind360": "123",
    "windDir": "东南风",
    "windScale": "1",
    "windSpeed": "3",
    "humidity": "72",
    "precip": "0.0",
    "pressure": "1003",
    "vis": "16",
    "cloud": "10",
    "dew": "21"
  },
  "refer": {
    "sources": [
      "QWeather",
      "NMC",
      "ECMWF"
    ],
    "license": [
      "QWeather Developers License"
    ]
  }
}
*/