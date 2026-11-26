// Kullanım: node build.js            -> tüm platformlar
//           node build.js gamepix    -> tek platform
// Çıktı: dist/<platform>/index.html ve <platform>.zip
const fs=require('fs'),path=require('path'),cp=require('child_process');
const GAMEMONETIZE_ID='3m2eztzdeyr48krppda5cjgeylkw52cw';

const P={
// lb: oyun içi (yerel) Lider Tablosu butonu görünsün mü
gamemonetize:{lb:false,head:`<script>
window.gmAd={pause:null,start:null};
window.SDK_OPTIONS={gameId:"${GAMEMONETIZE_ID}",onEvent:function(a){
  if(a.name==="SDK_GAME_PAUSE"&&gmAd.pause)gmAd.pause();
  if(a.name==="SDK_GAME_START"&&gmAd.start)gmAd.start();}};
(function(a,b,c){var d=a.getElementsByTagName(b)[0];a.getElementById(c)||(a=a.createElement(b),a.id=c,a.src="https://api.gamemonetize.com/sdk.js",d.parentNode.insertBefore(a,d))})(document,"script","gamemonetize-sdk");
window.PF={lb:false,preroll:true,ad:function(){return new Promise(function(res){
  var w=0,iv=setInterval(function(){ // SDK async yüklenir: hazır olana dek en fazla 3 sn bekle
    if(typeof sdk!=="undefined"&&typeof sdk.showBanner==="function"){clearInterval(iv);go()}
    else if((w+=100)>=3000){clearInterval(iv);res()}},100);
  function go(){
  var t=setTimeout(res,4000); // reklam hiç başlamazsa oyunu bekletme
  gmAd.pause=function(){clearTimeout(t);t=setTimeout(res,60000)};
  gmAd.start=function(){clearTimeout(t);res()};
  try{sdk.showBanner()}catch(e){res()}}})}};
</script>`},

gamepix:{head:`<script>window.GamePixConfig={lifecycle:'manual'};</script>
<script src=\"https://integration.gamepix.com/sdk/v3/gamepix.sdk.js\"></script>
<script>
// GamePix SDK v3 (modern API). Leaderboard GamePix SDK'sında yok -> gizli (lb:false).
window.PF={lb:false,
  lang:function(){return window.GamePix&&GamePix.lang?GamePix.lang():''},
  ad:function(){return window.GamePix&&GamePix.ads?Promise.resolve(GamePix.ads.interstitial()).catch(function(){}):Promise.resolve()},
  loaded:function(){if(!window.GamePix||!GamePix.lifecycle)return;
    try{GamePix.lifecycle.loading(100)}catch(e){}
    Promise.resolve(GamePix.lifecycle.loaded()).catch(function(){})},
  start:function(){window.GamePix&&GamePix.lifecycle&&GamePix.lifecycle.gameStart()},
  over:function(s,best){if(!window.GamePix)return;
    if(best&&s>0)GamePix.happyMoment('high_score');else GamePix.sadMoment('game_over')}};
if(window.GamePix&&GamePix.events){
  GamePix.lifecycle&&GamePix.lifecycle.loading(0);
  GamePix.events.on('pause',function(){PF.host&&PF.host(true)});
  GamePix.events.on('resume',function(){PF.host&&PF.host(false)});
  var sOff=function(){PF.snd&&PF.snd(true)},sOn=function(){PF.snd&&PF.snd(false)};
  GamePix.soundOff=sOff;GamePix.soundOn=sOn; // Player'ın kontrol ettiği tanım
  GamePix.events.on('soundOff',sOff);GamePix.events.on('soundOn',sOn);
}
</script>`},

yandex:{head:`<script src="/sdk.js"></script>
<script>
var ysP=window.YaGames?YaGames.init().catch(function(){return null}):Promise.resolve(null);
window.PF={lb:true,
  ad:function(){return ysP.then(function(y){return y&&y.adv?new Promise(function(res){
    y.adv.showFullscreenAdv({callbacks:{onClose:function(){res()},onError:function(){res()}}})}):0})},
  loaded:function(){ysP.then(function(y){y&&y.features&&y.features.LoadingAPI&&y.features.LoadingAPI.ready()})}};
</script>`},

dev:{head:`<script>window.PF={lb:true};</script>`} // SDK'sız test sürümü
};

const src=fs.readFileSync(path.join(__dirname,'index.src.html'),'utf8');
if(!src.includes('<!--PLATFORM_HEAD-->'))throw new Error('Yer tutucu yok');
for(const n of (process.argv[2]?[process.argv[2]]:Object.keys(P))){
  if(!P[n]){console.log('Bilinmeyen platform:',n);continue}
  const dir=path.join(__dirname,'dist',n);fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,'index.html'),src.replace('<!--PLATFORM_HEAD-->',()=>P[n].head));
  const zip=path.join(__dirname,'dist',n+'.zip');try{fs.unlinkSync(zip)}catch(e){}
  cp.execSync(`zip -j -q "${zip}" index.html`,{cwd:dir});
  console.log('OK',n,'->',path.relative(__dirname,zip));
}
