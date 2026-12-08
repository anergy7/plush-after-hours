export const themes=[
 ['MOONLIGHT','月光旅店','Moonlight Inn','月亮下班以后，小动物在这里留宿。','After the moon clocks out, little travelers check in.','#fbb5a8','#725da6','#302343','☾'],
 ['MOSS','苔森邮局','Moss Post','林间的信，永远会送到。','Every letter finds its way through the woods.','#b4dfae','#418071','#173b35','❋'],
 ['SUGAR','云朵烘焙','Cloud Bakery','刚出炉的拥抱，请趁热带走。','Fresh-baked hugs, best taken home warm.','#fec19c','#bc696b','#4a2b46','✿'],
 ['TIDE','潮汐灯塔','Tide Lantern','小小一盏灯，照亮整片海。','A tiny lantern for a very big sea.','#8de4ed','#427caa','#152b48','≈'],
 ['ORBIT','轨道小站','Orbit Station','宇宙最后一班车，还留了座。','The last shuttle has saved you a seat.','#d3b6fa','#705cab','#2d204e','✦'],
 ['KINGDOMS','三国群英','Three Kingdoms','桃园灯火未眠，英雄化作掌心绒偶。','Under peach-garden lanterns, heroes rest in plush.','#f2c17e','#8e352e','#2b1414','⚔'],
 ['MARSH','水浒聚义','Liangshan Hall','八百里水泊夜泊，好汉今夜不醉不归。','By the misty marsh lanterns, gallant outlaws gather.','#e8c574','#3b695e','#162623','酒'],
 ['EXPRESS','午夜铁道','Midnight Express','汽笛划过星夜站台，下一站开往温柔梦境。','Whistles echo across the moonlit platform, bound for soft dreams.','#e6b96a','#2e4359','#141d29','🚂'],
 ['AERO','航模奇物馆','Model Hangar','经典飞机与复古微缩模型，精致涂装一眼入迷。','Classic aircraft and retro scale miniatures crafted to collect.','#7cc6fe','#34495e','#16222e','✈']
].map(([code,zh,en,story,storyEn,accent,base,back,icon])=>[code,zh,en,story,accent,base,back,icon,storyEn]);

const data=[
 ['月耳兔','Moonbun','rabbit','#c6a4ee','#ffcee8'],['晚霞狐','Dusk Fox','fox','#efa16e','#fff0d1'],['星角鲸','Star Narwhal','narwhal','#9b9cce','#f5d1f6'],['夜绒蝠','Velvet Bat','bat','#8e6ec0','#e0a6db'],['睡帽猫','Wizard Cat','wizard','#eecda5','#9875ce'],['梦泡鲵','Dream Axolotl','axolotl','#cea0ee','#f19eb7'],
 ['芒果蛙','Mango Frog','frog','#91c67a','#ffe2a0'],['苔绒熊','Moss Bear','bear','#88ac6a','#e6d7a1'],['灯伞菇','Lantern Cap','mushroom','#e7bc8d','#dc8a51'],['卷叶刺猬','Leaf Hedgehog','hedgehog','#d4ac77','#957658'],['露珠蜗牛','Dew Snail','snail','#8fccab','#d4b3e9'],['绿芽龙','Sprout Dino','dino','#77be95','#e2e8a3'],
 ['草莓喵','Berry Cat','cat','#ee9ea9','#e76c8a'],['焦糖鸭','Custard Duck','duck','#eed2a0','#bf805a'],['牛角包狗','Croissant Pup','dog','#da986a','#fbd38c'],['团子海豹','Dumpling Seal','seal','#f1e0d9','#f4adbc'],['甜甜圈熊','Donut Bear','donut','#9f6d64','#eda7bf'],['蓝莓纸杯兔','Cupcake Bunny','cupcake','#aebbe8','#f5bdd6'],
 ['晴港鲸','Harbor Whale','whale','#6ac9da','#d5f2ef'],['小珊瑚','Coral Octo','octopus','#eb8d99','#fad0c4'],['浪花星','Foam Star','star','#f4ce9f','#f99c92'],['蓝夜企鹅','Blue Penguin','penguin','#5a7099','#e9e6df'],['小海马','Tiny Seahorse','seahorse','#8cd5da','#efc1e0'],['抱贝水獭','Shell Otter','otter','#d6b797','#fbddd1'],
 ['桃云羊','Peachcloud','sheep','#eab1ba','#fff2e7'],['太阳狮','Sunny Lion','lion','#e69658','#ffcf8a'],['双星喵','Twin Star','alien','#7fd4ce','#e5ace3'],['环星熊猫','Saturn Panda','panda','#b7a7e1','#e1d8f8'],['火箭小熊猫','Rocket Panda','rocket','#e39280','#f9d1aa'],['午夜小龙','Midnight Dragon','dragon','#615b94','#b8abeb'],
 // IP residents (30..39), two per original machine.
 ['蜜袋鼯','Honey Glider','glider','#b9aec9','#f6e3f0',2],['起源·小日','Origin Sun','sunorigin','#f6a94a','#ffe08a',3],
 ['边牧','Boss Collie','collie','#34303a','#f5f1ea',2],['绵羊','Woolly','lamb','#f7f0e6','#f4b6c8',1],
 ['汉宝','Hanbao','hamster','#e7b06a','#f3c06a',1],['牟宝','Moubao','calf','#f7f3ee','#3a3236',1],
 ['沙蟹','Sandy Crab','crab','#f2a678','#ffd6b0',1],['远宝','Yuanbao','turtle','#6fcfc4','#c98e55',2],
 ['羽宝','Mr Sun Yubao','sunboy','#ffd9bf','#7cc4f0',3],['羽宝·啾','Yubao Chick','sunchick','#ffd257','#7cc4f0',2],
 // Machine 06: Three Kingdoms series (40..47)
 ['刘备','Liu Bei','liubei','#f7d9be','#c88c46',2],['关羽','Guan Yu','guanyu','#e28479','#2f7a55',3],
 ['张飞','Zhang Fei','zhangfei','#f0cbb0','#3a343d',1],['诸葛亮','Zhuge Liang','zhuge','#fae0c8','#5c7da3',3],
 ['赵云','Zhao Yun','zhaoyun','#fae2cc','#dce4ee',2],['曹操','Cao Cao','caocao','#f5d9c0','#2c2638',2],
 ['周瑜','Zhou Yu','zhouyu','#fbe1ca','#b83838',1],['吕布','Lu Bu','lubu','#f7dac2','#c9343e',3],
 // Machine 07: Water Margin series (48..55)
 ['宋江','Song Jiang','songjiang','#f4d4b8','#8c583a',2],['鲁智深','Lu Zhishen','luzhishen','#eec7a4','#46424a',2],
 ['武松','Wu Song','wusong','#f4d2b4','#c93f35',3],['林冲','Lin Chong','linchong','#f7dcc4','#395370',3],
 ['李逵','Li Kui','likui','#b98868','#423633',1],['吴用','Wu Yong','wuyong','#fae0c7','#698399',1],
 ['扈三娘','Hu Sanniang','husanniang','#fde2d2','#d94a64',2],['燕青','Yan Qing','yanqing','#fae0c8','#4f8270',1],
 // Machine 08: Midnight Express Train series (56..63)
 ['蒸汽小黑头','Steamie No.1','steam','#3b3944','#d9a852',1],['绿皮慢车','Green Sleeper','greensleeper','#2f684e','#f2d16b',0],
 ['复兴号红龙','Fuxing Red','fuxing','#ebeef2','#c93438',3],['和谐号小白','Harmony White','harmony','#f5f8fc','#4a8fd6',1],
 ['樱花电车','Sakura Tram','sakuratram','#f5b7c6','#fff3e6',2],['东方快车','Orient Gold','orient','#223352','#e2bc6b',3],
 ['雪国破冰号','Snowpiercer','snowtrain','#8ac4dc','#f08b3e',2],['列车长喵','Conductor Cat','conductorcat','#f2c18a','#2b3d5c',2],
 // Machine 09: Aero & Retro Scale Models (64..71) — non-plush hard-surface miniatures!
 ['红白双翼机','Red Biplane','biplane','#d9413b','#f7f4ec',1],['银翼客机','Sky Jetliner','jetliner','#f2f5f9','#3a82d6',2],
 ['超音速战机','Stealth Jet','fighter','#586475','#f2b749',3],['救援直升机','Rescue Heli','heli','#f27435','#f7f5f0',1],
 ['旁轴胶片机','Retro Camera','camera','#2e3138','#d8dce3',2],['掌上游戏机','Pocket Boy','console','#e5e2d9','#7c4dff',1],
 ['复古随身听','Tape Walkman','walkman','#3c78c8','#d9dfe8',2],['意式咖啡机','Mini Espresso','espresso','#c93d42','#dfe3e8',3]
];

export const bios={
 30:['夜里最精神，滑翔时会把蜂蜜罐抱得紧紧的。','Wide awake at night; never lets go of the honey jar mid-glide.'],
 31:['一切开始的小太阳。白天值班，晚上在月光旅店补觉。','The little sun where it all began. Works days, naps at the Moonlight Inn.'],
 32:['苔森邮局的主管，嘴上严格，咖啡永远多买一杯给绵羊。','Strict on the surface; always buys an extra coffee for Woolly.'],
 33:['认真又容易害羞的助理，文件夹里夹着给边牧的便签。','A shy, diligent assistant. There is a note for Collie in her folder.'],
 34:['把汉堡当帽子戴的仓鼠，腮帮子里永远存着薯条。','A hamster who wears a burger as a hat, with fries stashed in both cheeks.'],
 35:['哞一声就会掏出牛奶瓶，云朵烘焙的招牌奶源。','Says moo and offers you milk. The bakery\'s favourite supplier.'],
 36:['小小的钳子，大大的梦想。每天都比昨天多长一点点。','Small claws, big dreams. A little taller every day.'],
 37:['背着望远镜的海龟，想去看看最远的那座灯塔。','A turtle with a telescope, off to find the farthest lighthouse.'],
 38:['超级不爱走路、喜欢科技、怕疼怕痒、不爱吃辣、喜欢整蛊朋友。外表蠢萌，实际魔丸来的双鱼座。招牌是 POLO 衫。每个人都有被爱的权利。','Hates walking, loves tech, ticklish, no spicy food, loves pranking friends. Looks goofy, secretly a little menace. A Pisces in his signature polo. Everyone deserves to be loved.'],
 39:['羽宝的动物形态，一样爱整蛊，一样穿 POLO 衫。','Yubao\'s animal form. Same pranks, same polo.'],
 40:['仁德宽厚的桃园大哥，双股剑收在袖边，见谁都笑眯眯。','Gentle elder brother of the Peach Garden, twin swords tucked by his warm sleeves.'],
 41:['绿袍金甲美髯公，眯眼蓄力，迷你青龙偃月刀擦得锃亮。','Emerald robe and flowing plush beard, guarding the night with his tiny Green Dragon blade.'],
 42:['燕颔虎须的桃园三弟，嗓门很大，心地却比棉花还软。','Bristling dark beard and booming voice, yet softer at heart than plush cotton.'],
 43:['纶巾羽扇卧龙先生，夜观星象算好了你这一爪的角度。','Feather fan in hand, he already calculated the exact angle of your next claw.'],
 44:['白马银枪常山赵子龙，七进七出娃娃堆也片尘不染。','Clad in silver-white armor and azure cape, ever poised with his bright silver spear.'],
 45:['玄衣金冠曹孟德，一手佩剑一手诗卷，宁教我抓天下偶。','Crowned in black and gold with sword at his side — ambitious even in chibi plush form.'],
 46:['曲有误周郎顾，赤金都督披风下还抱着心爱的小古琴。','Scarlet commander cape and a tiny guqin; never misses a single off-key note.'],
 47:['头顶双长雉尾紫金冠，手握小方天画戟，机台最沉武力担当。','Twin pheasant plumes high on his golden crown, wielding a miniature halberd.'],
 48:['及时雨宋公明，举着袖珍杏黄「替天行道」旗招呼众家兄弟。','Holding a tiny apricot banner, always ready to welcome another friend into the hall.'],
 49:['花和尚鲁达，大颗佛珠配水磨禅杖，路见不平先拔垂杨柳。','Polished monk head, giant prayer beads and heavy staff — fierce yet warm-hearted.'],
 50:['景阳冈行者武二郎，红箍束发配虎纹护腰，酒葫芦里装满麦芽糖。','Red headband, tiger-stripe sash and a little crimson gourd slung at his waist.'],
 51:['八十万禁军教头，风雪大毡笠压低眉眼，红缨枪尖一点寒芒。','Broad felt hat against the swirling snow, red-tasseled spear resting at his side.'],
 52:['黑旋风铁牛，炸毛络腮胡配一对小板斧，笑起来憨态可掬。','Wild dark beard and twin mini axes, grinning ear to ear whenever food arrives.'],
 53:['智多星吴学究，左手羽扇右手金算盘，替梁山算尽天下粮草。','Feather fan and a gleaming brass abacus, quietly plotting the cleverest moves.'],
 54:['一丈青扈三娘，绯红绒球双翎冠配日月双刀，飒爽不输须眉。','Crimson pom-pom plumes and twin crescent blades — swift, bright and fearless.'],
 55:['浪子燕小乙，鬓边簪一朵小花，抱着琵琶走遍东京汴梁的夜色。','A blossom tucked by his temple and a tiny pipa in his arms, charming every street.'],
 56:['黑金涂装的老式蒸汽机车，烟囱里永远冒着甜甜的棉花糖蒸汽。','A classic black-and-brass steam engine puffing sweet cotton-candy clouds.'],
 57:['哐当哐当开得很慢的绿皮车，车顶还顶着一只软乎乎的卧铺小枕头。','A nostalgic green sleeper car clacking gently along, topped with a cozy pillow.'],
 58:['银白流线鼻翼配中国红闪电飘带，全机台最爱抢着进洞的贴地飞行王。','Sleek silver nose with a crimson lightning stripe—the fastest plush on the rails.'],
 59:['珍珠白机身配天空蓝浪纹，发车前总是礼貌地轻轻鸣一声小喇叭。','Pearl-white body with sky-blue waves, politely tooting before every departure.'],
 60:['驶过海边樱花隧道的复古电车，车顶落满粉嫩花瓣和金色受电弓。','A vintage pastel tram gliding under cherry blossoms with a golden pantograph.'],
 61:['午夜深蓝鎏金王冠列车，连软绒车窗里都透着香槟色的烛光。','Midnight navy and champagne gold—a miniature palace on plush wheels.'],
 62:['穿行极地暴风雪的破冰机车，银色前铲配暖橙色探照灯，安全感拉满。','Armored glacier-blue snowplow engine with a bright arctic searchlight.'],
 63:['午夜站台的毛绒猫列车长，戴着金徽大盖帽，按时吹响发车铜哨。','Stationmaster cat in a gold-badged peaked cap, blowing his brass whistle on time.'],
 64:['经典红白双翼螺旋桨航模，机头银桨迎风欲转，充满飞行黄金年代的浪漫。','Vintage red-and-cream biplane miniature with a polished silver nose propeller.'],
 65:['珍珠白流线民航客机模型，蓝金涂装腰线配双发涡扇引擎，随时准备起飞。','Sleek pearl-white airliner model with azure livery stripes and twin turbofans.'],
 66:['钛灰隐身三角翼超音速战机模型，琥珀镀膜座舱盖与双垂尾锋芒毕露。','Titanium-gray delta-wing stealth jet model with an amber-tinted canopy.'],
 67:['高可视度暖橙白涂装救援直升机模型，顶部十字旋翼与防滑起落撬细节拉满。','High-visibility orange-and-white rescue helicopter miniature with twin rotor blades.'],
 68:['银黑经典金属旁轴胶片相机模型，多层蓝紫镀膜镜头与红点快门手感绝佳。','Classic silver-and-black rangefinder film camera with a coated glass lens.'],
 69:['童年回忆里的复古灰白掌机模型，像素绿屏配紫红按键，开机声仿佛就在耳边。','Nostalgic handheld game console miniature with a classic green dot-matrix screen.'],
 70:['钴蓝拉丝金属磁带随身听模型，透明窗里还能看见双卷轴缓缓转动。','Cobalt-blue brushed-metal cassette player miniature with visible twin reels.'],
 71:['复古奶油红意式半自动咖啡机模型，镀铬冲煮头下放着一只精致小白杯。','Retro crimson espresso machine miniature with chrome group head and tiny cup.']
};

export const rarity=[['常见','Common','#b2dfc3'],['少见','Uncommon','#9fdff2'],['稀有','Rare','#d5b4ff'],['传说','Legendary','#ffc68f']];
export const toys=data.map(([zh,en,kind,color,trim,level],id)=>({id,zh,en,kind,color,trim,level:level??[0,0,1,1,2,3][id%6],ip:id>=30,series:id<30?'classic':id<40?'ip':id<48?'kingdoms':id<56?'marsh':id<64?'express':'aero',image:'./art/'+id+'.webp'}));
export const TOTAL=toys.length,SET_SIZE=8,MACHINE_COUNT=themes.length;
// Machines 0..4 keep original 6 + 2 IP residents; Machines 5 (Three Kingdoms) & 6 (Water Margin) hold 8 dedicated heroes each.
export const members=m=>m<5?[m*6,m*6+1,m*6+2,m*6+3,m*6+4,m*6+5,30+m*2,31+m*2]:Array.from({length:8},(_,k)=>40+(m-5)*8+k);
export const machineOf=id=>id<30?Math.floor(id/6):id<40?Math.floor((id-30)/2):5+Math.floor((id-40)/8);

export const copy={
 collection:['收藏柜','Collection'],workshop:['造娃工坊','AI Creator'],open:['好友同台街机','CO-OP ARCADE'],title:['一起抓娃娃','Claw Together'],tag:['瞄准黄金时刻，一爪带它回家。','Wait for the golden pulse—bring one home.'],live:['营业中','OPEN'],viewHint:['点玩偶瞄准 · 拖动观察','Tap to aim · Drag to orbit'],webgl:['当前浏览器未能启动 3D，请在支持 WebGL 2 的浏览器打开。','3D could not start. Open in a WebGL 2–enabled browser.'],machineLabel:['当前机台','CURRENT MACHINE'],balance:['金币','Coins'],refill:['补充金币','Refill'],free:['免费游玩','FREE PLAY'],align:['对准玩偶','Aim the claw'],rotate:['旋转抓爪','Rotate'],grab:['放下抓爪','Drop claw'],cost:['1 金币','1 coin'],keys:['方向键 / WASD 移动 · Q/E 旋转 · 空格抓取','Arrows / WASD to move · Q/E to rotate · Space to grab'],local:['本地存档 · 不涉及真实货币','Local save · No real money'],admin:['管理后台','Admin'],share:['分享游戏','Share game'],card:['制作收藏卡','Make card'],saveCard:['保存 PNG','Save PNG'],owned:['我的收藏','My shelf'],dex:['完整图鉴','Full index'],empty:['收藏柜还是空的。抓到第一只玩偶后，它就会住进来。','Your shelf is empty. Catch a plush to bring it home.'],ready:['准星闪金光时下爪触发 PERFECT 加成！','Drop when the ring flashes gold for PERFECT grip!'],lower:['抓爪下降…','Lowering the claw…'],close:['正在收爪…','Closing the claw…'],lift:['慢慢升起…','Lifting…'],carry:['前往取物口…','Taking it to the chute…'],release:['落入取物口…','Into the chute…'],miss:['差一点！准星闪金光时下爪抓力更稳。','Slipped! Drop on the golden ring pulse for stronger grip.'],win:['带回家了！','Caught it!'],new:['图鉴已解锁','New index entry'],duplicate:['收藏数量 +1','Collection count +1'],none:['补充金币即可继续。','Get more free coins to keep playing.'],copied:['链接已复制！','Link copied!'],started:['正在启动机台…','Opening the arcade…']
};
