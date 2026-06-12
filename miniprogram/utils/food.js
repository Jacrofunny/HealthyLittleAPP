// utils/food.js

// 🥑 20种日常常见食物卡路里对照表（每100克标准数值）
const COMMON_FOOD_MAP = [
  { name: '🍚 米饭', kcalPer100g: 116 },
  { name: '🍞 面包', kcalPer100g: 265 },
  { name: '🍎 苹果', kcalPer100g: 53 },
  { name: '🍌 香蕉', kcalPer100g: 93 },
  { name: '🥚 鸡蛋(个)', kcalPer100g: 143 },
  { name: '🥛 牛奶', kcalPer100g: 54 },
  { name: '🥩 牛肉', kcalPer100g: 250 },
  { name: '🍗 鸡胸肉', kcalPer100g: 133 },
  { name: '🐖 瘦猪肉', kcalPer100g: 143 },
  { name: '🐟 鱼肉', kcalPer100g: 113 },
  { name: '🥬 绿叶蔬菜', kcalPer100g: 20 },
  { name: '🥔 土豆', kcalPer100g: 77 },
  { name: '🍠 红薯', kcalPer100g: 86 },
  { name: '🥑 牛油果', kcalPer100g: 160 },
  { name: '🥜 坚果', kcalPer100g: 600 },
  { name: '🍜 汤面', kcalPer100g: 110 },
  { name: '🥟 水饺', kcalPer100g: 240 },
  { name: '🍟 炸薯条', kcalPer100g: 312 },
  { name: '🍔 汉堡包', kcalPer100g: 260 },
  { name: '☕ 拿铁咖啡', kcalPer100g: 50 }
];

// 🌟 用 CommonJS 规范把数据导出去，供全项目调用
module.exports = {
  foodList: COMMON_FOOD_MAP
};