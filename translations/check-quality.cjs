"use strict";

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const PROJECT = path.resolve(__dirname, "..");
const source = fs.readFileSync(path.join(PROJECT, "static/js/i18n.js"), "utf8");
const marker = "const MESSAGES = ";
const start = source.indexOf(marker);
const end = source.indexOf("function normalizeLanguage", start);
const literal = source.slice(start + marker.length, end).trim().replace(/;\s*$/, "");
const messages = vm.runInNewContext("(" + literal + ")", {});

const keys = Object.keys(messages["zh-CN"]);
const simplifiedOnly = /[这说时电对为们请谢欢爱问间见现实发经让应该从众华单车东马鸟鱼龙么还进运达过读语识记认议论试课谁调谈汉观权备务义乐习买卖专业丝两严丰临丽举乡亲仅仓仪价优伟传伤侦侧俭债倾偿储儿党军农冲净凤凭凯击刘则刚创删别劝动劳势勋匀区医协卫厂厅历压厌页壮声壳处复够头夹夺奋奖妆妇妈娱婴宁宽宾导尽层岛帅师帜带帮广庆库废异弃张弹强归当录彻径忆忧怀态总恋恳恶恼悦悬惊惧惨惩愿愤懒战户扑执扩扫扬扰抚抛抢护报担拟拢拥择挂挤挥损换据捡掷揽撑敌敛断无旧显晓暂术机杀杂条来杨极构枪档桥梦检楼欧歼残殡毁气汤沟没沪泪泼泽洁洒浃浅浆浇浊测济浏浓涂润涨渐渔渗温湾湿溃滚满滤滥滨滩灭灯灵灾炉点炼烂烛烟烦烧热爷牵牺状犹狱狮独狭献环玻玛琐画畅疗疯痒痴瘫癣皂皱盐监盖盘码确碍礼祸离种积称秽稳穷窃窍窑窜窝竖竞笔筹签简箩篮类粮紧纟红纤约级纪纯纳纵纷纸纹纺线练组细终结绕绘给络绝统继绩绪续维综绿缓编缘缩缴网罗罚习联聪肃肠肤肿胀胁胆胜脏脑脸腊腾舰舱艰艳艺节苏药获莹营萧萨蓝虑虚虫虽蚀蚁蛮补装规视览觉触计订讨训讯讲讳许讼讽设访证评诉诊词译诗诚话诞询详误诸谅谦谱贝负贡财责贤败账货质贩贪贫购贮贯贱贴贵贷贸费贺贼贾资赋赌赏赔赖赚赛赞赠赢跃践踪轨转轮软轻载较辅辆辈辉辑输辞边迁迈远违连迟适选逊递逻遗邓邮郑释针钉钓钟钢钥钦钩钱铁铃铅银铺链错鉴键长闭闯闲闷闹闻阅队阳阴阶际陆陈险随隐难雾静顶项顺须顾顿预领频题颜额风飞饭饮饰饱饲饼驾验骑骗鲜鸡鸣鸭鸽鹰黄黑党鼓]/;
const cjk = /[㐀-鿿]/;
let issues = 0;

for (const key of keys) {
  const ja = messages.ja[key];
  const es = messages.es[key];
  const match = ja.match(simplifiedOnly);
  if (match) {
    issues += 1;
    console.log(`JA ${key}: U+${match[0].codePointAt(0).toString(16)} ${match[0]} :: ${ja}`);
  }
  if (cjk.test(es)) {
    issues += 1;
    console.log(`ES ${key}: CJK :: ${es}`);
  }
}

const jaEqualsEn = keys.filter((key) => messages.ja[key] === messages.en[key]);
const esEqualsEn = keys.filter((key) => messages.es[key] === messages.en[key]);
console.log(`keys=${keys.length} ja==en=${jaEqualsEn.length} es==en=${esEqualsEn.length} issues=${issues}`);
console.log("ja==en sample:", jaEqualsEn.slice(0, 40).map((key) => `${key}=${messages.en[key]}`).join(" | "));
console.log("es==en sample:", esEqualsEn.slice(0, 40).map((key) => `${key}=${messages.en[key]}`).join(" | "));