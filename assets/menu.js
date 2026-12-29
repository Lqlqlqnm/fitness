/* 参考食材：名称、计量单位、每单位基数、蛋白质/碳水/脂肪（克）。品牌值以包装替换。 */
(function(root){
  'use strict';
  const foods={
    oats:['ohmyfood 燕麦碗（50g）','袋',1,6,32,5],
    yogurt:['七鲜脱脂希腊酸奶','g',100,9,5,0],
    berries:['莓果','g',100,1,12,0.5],milk:['低脂奶','ml',100,3.4,5,1.5],
    egg:['即食熟蛋','个',1,6,0.5,5],rice:['米饭（熟）','g',100,2.6,28,0.3],
    beef:['瘦牛肉末（熟）','g',100,26,0,8],thigh:['去皮鸡腿肉（熟）','g',100,26,0,10],shrimp:['虾仁（熟）','g',100,24,0,1],
    veg:['混合蔬菜','g',100,2,7,0.3],oil:['橄榄油','g',100,0,0,100],
    fruit:['苹果（中等）','个',1,0.5,25,0.3],nuts:['原味坚果','g',100,18,20,55],
    tofu:['嫩豆腐','g',100,6,2,3],chicken:['鸡胸肉末（熟）','g',100,31,0,4],
    fish:['鳕鱼（熟）','g',100,23,0,1],tomato:['番茄','g',100,1,4,0.2]
  };
  function nutrition(items){
    let protein=0,carbs=0,fat=0;
    for(const [key,amount] of Object.entries(items)){
      const [,,base,p,c,f]=foods[key];
      protein+=p*amount/base; carbs+=c*amount/base; fat+=f*amount/base;
    }
    return {protein,carbs,fat,kcal:protein*4+carbs*4+fat*9};
  }
  function menu(i,mode='rest'){
    const extra=mode==='train'?50:0;
    const breakfast={id:'breakfast',title:'隔夜燕麦碗＋即食熟蛋',items:{oats:1,yogurt:170,berries:100,milk:100,egg:1},
      how:'前一晚拌好燕麦和奶，密封冷藏，早上加酸奶、莓果。鸡蛋另放；非即食莓果按包装加热处理。'};
    const lunch={id:'lunch',title:i%2?(i===5?'番茄虾仁饭':'番茄牛肉饭'):'黑椒鸡腿饭',items:{rice:220+extra,...(i%2?{...(i===5?{shrimp:130,oil:10}:{beef:120,oil:5}),tomato:100,veg:100}:{thigh:130,veg:200,oil:5}),egg:1,fruit:1,nuts:15},
      how:'午餐另带冷藏即食熟蛋、水果和坚果。鸡蛋剥壳单独吃，不整颗微波。'};
    const choices=[['虾仁时蔬饭',{shrimp:130,veg:200,oil:10}],['番茄豆腐鸡肉饭',{tomato:150,tofu:200,chicken:80,veg:100,oil:5}],['鳕鱼时蔬饭',{fish:150,veg:200,oil:10}]];
    const [title,main]=choices[[0,1,0,1,0,2,2][i]];
    const dinner={id:'dinner',title,items:{rice:200+extra,...main},how:i<5?'提前做熟，冷冻份先冷藏解冻，保冷带到公司，吃之前再热。':'鱼和蔬菜分开微波，中途翻面或搅拌；用温度计确认熟透。'};
    const meals=[breakfast,lunch,dinner];
    return {meals,total:nutrition(sum([meals]))};
  }
  function sum(days){
    const quantities={};
    for(const {items} of days.flat())for(const [key,n] of Object.entries(items))quantities[key]=(quantities[key]||0)+n;
    return quantities;
  }
  const swaps={
    quick:[['酸奶燕麦杯','即食燕麦拌酸奶，配香蕉。'],['即食鸡腿饭','全熟鸡腿、即食米饭和即食蔬菜，按包装说明处理。'],['鸡蛋三明治','现成鸡蛋三明治，搭配牛奶和水果。']],
    out:[['蛋堡配豆浆','选鸡蛋堡和豆浆，按胃口加水果。'],['鸡腿盖饭','点一份鸡腿饭，加一份青菜，酱汁分装。'],['番茄牛肉饭','牛肉饭配时蔬，也可以换成豆腐饭。']]
  };
  function flexible(i,mode,choices={}){
    const meals=menu(i,mode).meals.map((meal,n)=>{
      const kind=choices[meal.id];if(!kind)return meal;
      const [title,how]=swaps[kind][n];return {id:meal.id,title,how,kind,items:{}};
    });
    return {meals,known:meals.filter(m=>!m.kind).length,total:nutrition(sum([meals]))};
  }
  const api={flexible,menu,foods,nutrition,sum};
  root.FitnessMenu=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
