"use strict";

const CircleLesson = (() => {
  const {title, stages, names, point, normTurn, sectionRadius, choices, readAnswer, error, silhouettes} = CircleData;
  const key = "sansu-hitotsuzutsu-circle-v1";
  const middle = [160, 110];
  const dimensions = [320, 220];
  const sector = 15;
  const sectors = 360/sector;
  const compassScale = 14;
  const prompts = {
    silhouettes:"球は アと イの どちらかな。",
    center:"円の 中心は どの 点かな。",
    radius:"青い 線と 同じ 長さで、円の ふちまで とどく 点は どれかな。",
    diameter:"円の ふちから ふちまで、中心を 通る 直径を えらぼう。",
    solid:"切る 前の ボールは、どちらの 形かな。",
    slice:"ボールを 中心で 切ったよ。切り口を 正面から 見ると、どんな 形かな。",
    largest:"球の 切り口が いちばん 大きく なるのは どちらかな。",
  };
  const instructions = {
    silhouettes:"下の ボタンで、同じ 二つの 立体を 別の 向きから 見よう。",
    center:"点を おして、ふちまでの 長さを くらべよう。",
    radius:"青い はしを ふちに そって 動かそう。下の ボタンでも 回せるよ。",
    diameter:"線を はしから はしまで なぞるか、名前を おそう。",
    length:"線を おすと、中心で 二つに 分けられるよ。",
    compass:"ひらきを えらんで、えんぴつの 点を 一周 動かそう。下の ボタンでも かけるよ。",
    solid:"下の ボタンで ボールと 切り口を 見くらべよう。",
    slice:"「切り口を みる」を おして、正面から 見よう。",
    largest:"切る 場所を 横に 動かして、切り口の 大きさを くらべよう。",
  };
  const errors = {
    view:"「横から」を おして、見え方を くらべよう。",
    silhouettes:"上からは どちらも 円に 見えるね。横から 見た ふちを たどろう。",
    blank:"答えを 入れてから、たしかめよう。",
    format:"図の 名前や 答えの ことば、または 数を 入れてみよう。",
    center:"その 点から ふちまで。右と 左、上と 下を くらべよう。",
    inside:"その 点は 円の うちがわ。青い はしが とどく ところを 見よう。",
    outside:"その 点は 円の そとがわ。青い はしが とどく ところを 見よう。",
    offCenter:"ふちから ふちまで あるね。まん中の 点を 通るかな。",
    oneEnd:"中心には とどくね。もう 一方の はしも 円の ふちまで とどくかな。",
    whole:"その 数は 円の はしから はしまでの 長さ。中心までの ぶんだけ 考えよう。",
    double:"求めるのは、はしから 中心まで。はしから はしまでより 短いよ。",
    half:"同じ 長さが 二つで もとの 長さに なるか、たしかめよう。",
    short:"ひらきが せまいよ。えんぴつの 点が 目じるしまで とどくかな。",
    long:"ひらきが 広いよ。えんぴつの 点が 目じるしを 通りすぎていないかな。",
    turn:"ひらきは 合っているよ。点を 動かして、線を 一周 つなごう。",
    solid:"ボールは 手で つかめるね。厚みを かくにんしよう。",
    slice:"正面から 見た 切り口の ふちを たどってみよう。",
    largest:"切る 場所を 変えて、右の 切り口の 大きさを くらべよう。",
    retry:"もう一度 たしかめよう。",
    unfinished:"点を 一周 動かしてから、たしかめよう。",
  };
  const hints = {
    silhouettes:["「横から」を おして、二つの 輪郭（りんかく）を 見よう。","まっすぐな ところが あるか、ふちを たどろう。","さらに 「ななめから」で 見くらべよう。","たとえば、ボールは どの 向きからも 円の 輪郭に 見えるよ。"],
    center:["円の 中心から 円の ふちまでは、どの 向きも 同じ 長さ。","えらんだ 点から ふちまで、線を のばして くらべよう。","四つの 向きの 線を くらべて、長さが そろう 点を さがそう。","たとえば、右へ 3cm、左へ 5cmなら、その 点は 中心では ないね。"],
    radius:["円の 中心から ふちまでの 線を 半径と いうよ。","青い 線は 長さが 変わらないよ。中心を うごかさず 回そう。","青い 点が ぴったり かさなる 点が あるか、いろいろな 向きで 見よう。","たとえば、中心から ふちまでが 5cmなら、どの 向きの 半径も 5cmだよ。"],
    diameter:["直径の 両はしは 円の ふちに あるよ。","両はしが ふちに ある 線で、中心を 通るものを さがそう。","中心の 点に 注目して、線が そこを 通りぬけるか 見よう。","たとえば、中心まで 4cm、そこから 反対の ふちまで 4cm。合わせて 直径は 8cm。"],
    length:["半径は 円の ふちから 中心まで。","はしから はしまでの 直径を、中心で 分けよう。","左右の かっこに 同じ 数が 入るよ。二つを 合わせると もとの 長さ。","たとえば、直径が 6cmなら、3cmと 3cmに 分かれるね。"],
    compass:["はりの 点は うごかさず、えんぴつだけを 回すよ。","はりから えんぴつまでの 長さが 半径。目じるしまでの 長さに 合わせよう。","えんぴつと 目じるしが 重なったら、一方向に 回そう。線の とぎれた ところも つなごう。","たとえば、半径 2cmの 円では、はりから えんぴつまで 2cmに するよ。"],
    solid:["手で つかんだ ボールを 思いうかべよう。","切る 前の ボールは 奥にも ふくらんで いるよ。","切った 面だけを 取り出すと、平らな 形に なるよ。","たとえば、丸い 紙は 平らな 円。丸い まりは 立体の 球だよ。"],
    slice:["切った ところに できた 面が 切り口だよ。","右の 図は 切った 面を 正面から 見た 形だよ。","ふちが まっすぐか、切れめなく まがっているか 見よう。","たとえば、球を 切った 面の ふちは、丸い 紙の ふちと 同じ 形だよ。"],
    largest:["切る 位置が 変わると、切り口の 大きさも 変わるよ。","切る 場所を 横に 動かして、右の 図を 見よう。","中央と、左右どちらかに ずらした ときとで くらべよう。","たとえば、小さな ふたと 大きな ふたを 重ねると、どちらが 大きいか くらべられるね。"],
  };
  const fresh = (results = [], keyboard = false) => ({
    results, keyboard, choice:null, text:"", hint:0, level:0, issue:"", done:false,
    turn:null, trail:[], split:false, section:null, viewpoint:"top", sideSeen:false,
  });
  let panel, stage, index, state, say, gesture;
  const row = () => stage?.rows[state.results.length];
  const button = (id, label, attrs = "", cls = "quiet-button") =>
    '<button type="button" id="circle-'+id+'" class="'+cls+'"'+attrs+'>'+label+'</button>';
  const pressed = value => ' aria-pressed="'+value+'"';
  const load = () => {
    try { return JSON.parse(LessonRuns.storage.getItem(key)) || {}; } catch { return {}; }
  };
  const save = () => {
    try { LessonRuns.storage.setItem(key,JSON.stringify({...load(),[index]:state})); } catch {}
  };
  function prompt(p) {
    if (p.kind==="compass") return "半径 "+p.radius+"cmの 円を かこう。";
    if (p.kind==="length") return "直径 "+p.diameter+"cmの 円。はしから 中心までは 何cmかな。";
    return prompts[p.kind];
  }
  const spoken = () => !stage ? title : !row() ? "れんしゅう おしまい。" :
    state.done ? "できたね。" : prompt(row());
  const line = (a,b,cls = "") => '<line class="'+cls+'" x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'"/>';
  const dot = ([x,y],r = 4,cls = "") => '<circle class="'+cls+'" cx="'+x+'" cy="'+y+'" r="'+r+'"/>';
  const textAt = ([x,y],label,cls = "") => '<text class="'+cls+'" x="'+x+'" y="'+y+'">'+label+'</text>';
  const svg = (art,label) => '<svg viewBox="0 0 320 220" role="img" aria-label="'+label+'">'+art+'</svg>';
  const distance = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
  const directions = [0,90,180,270];
  const width = p => p.widths[state.choice]*compassScale;
  const angleNow = p => state.turn ?? (p.kind==="compass" ? p.start : p.turn+90);
  const withBoard = (art,label,gestureName = "") =>
    '<div class="circle-board"'+(gestureName ? ' data-gesture="'+gestureName+'"' : '')+'>'+svg(art,label)+'</div>';

  function centerPoints(p) {
    const points = [point(middle,35,p.turn),point(middle,38,p.turn+133)];
    points.splice(p.correct,0,middle);
    return points;
  }

  function radiusPoints(p) {
    const distances = [];
    distances[p.correct] = p.radius;
    distances[(p.correct+1)%3] = p.radius-24;
    distances[(p.correct+2)%3] = p.radius+20;
    return distances.map((r,i) => point(middle,r,p.turn+120*i));
  }

  function diameters(p) {
    const r = p.radius;
    const shift = point(middle,r*.55,p.turn-90);
    const half = sectionRadius(r,r*.55);
    const segments = [
      [point(shift,half,p.turn),point(shift,half,p.turn+180)],
      [middle,point(middle,r,p.turn+87)],
    ];
    const drawn = [];
    drawn[p.correct] = [point(middle,r,p.turn),point(middle,r,p.turn+180)];
    drawn[(p.correct+1)%3] = segments[0];
    drawn[(p.correct+2)%3] = segments[1];
    return drawn;
  }

  function rayFrom(p, origin) {
    const offset = [origin[0]-middle[0],origin[1]-middle[1]];
    return directions.map((angle,i) => {
      const projection = offset[i%2]*(i<2 ? 1 : -1);
      return point(origin,sectionRadius(p.radius,offset[(i+1)%2])-projection,angle);
    });
  }

  function circleBoard(p,guideSplit = false) {
    let art = dot(middle,p.radius,"circle-outline");
    if (p.kind==="center") {
      const points = centerPoints(p);
      if (state.choice!==null && !stage.solo) {
        const origin = points[state.choice];
        art += rayFrom(p,origin).map(end => line(origin,end,"circle-guide")).join("");
      }
      art += points.map((xy,i) => dot(xy,5,state.choice===i ? "circle-picked" : "")+
        textAt([xy[0],xy[1]-11],names[i])).join("");
      return withBoard(art,"円の 中に ア、イ、ウの 三つの 点","marks");
    }
    if (p.kind==="radius") {
      const points = radiusPoints(p);
      const reference = point(middle,p.radius,stage.solo ? p.turn+77 : angleNow(p));
      art += line(middle,reference,"circle-active")+dot(reference,6,"circle-active");
      art += points.map((xy,i) => dot(xy,5,state.choice===i ? "circle-picked" : "")+
        textAt([xy[0]+(xy[0]<160 ? -12 : 12),Math.max(15,Math.min(205,xy[1]-8))],names[i])).join("");
      return withBoard(art+dot(middle),"中心から のびた 青い 半径と、円の 内外や ふちに ある ア、イ、ウの 点",stage.solo ? "marks" : "rotate");
    }
    if (p.kind==="diameter") {
      art += diameters(p).map(([a,b],i) => {
        const label = a[0]<b[0] ? a : b;
        const anchor = p.correct===i || (p.correct+1)%3===i ? label : b;
        const v = point(middle,p.radius+15,Math.atan2(anchor[1]-110,anchor[0]-160)*180/Math.PI);
        return line(a,b,state.choice===i ? "circle-active" : "")+dot(a)+dot(b)+textAt(v,names[i]);
      }).join("");
      return withBoard(art+dot(middle,6,"circle-center"),"円の 中心の 点と、ア、イ、ウの 三本の 線","diameter");
    }
    const a = point(middle,p.diameter>20 ? 81 : 68,p.turn);
    const b = point(middle,p.diameter>20 ? 81 : 68,p.turn+180);
    art = dot(middle,distance(a,middle),"circle-outline")+line(a,b)+dot(middle,5,"circle-center");
    if (state.split || guideSplit) {
      art += line(a,middle,"circle-active")+line(middle,b,"circle-guide");
      art += [a,b].map(end => textAt([(end[0]+160)/2,(end[1]+110)/2-12],"？ cm")).join("");
    }
    return withBoard(art,"中心で 二つに 分けられる "+p.diameter+"センチメートルの 直径",stage.solo || guideSplit ? "" : "split");
  }

  function arc(radius,start,end) {
    const a = point(middle,radius,start);
    const b = point(middle,radius,end);
    return '<path class="circle-drawn" d="M '+a.join(" ")+' A '+radius+" "+radius+' 0 0 1 '+b.join(" ")+'"/>';
  }

  function compassArt(p) {
    const radius = p.radius*compassScale;
    const target = point(middle,radius,p.start);
    let art = (state.hint===3 ? dot(middle,radius,"circle-outline circle-guide") : "")+
      dot(target,8,"circle-target")+textAt([target[0]+(p.start===180 ? -18 : 15),target[1]-12],"目じるし","circle-small")+
      dot(middle,6,"circle-center")+textAt([155,130],"はり","circle-small");
    if (state.choice!==null) {
      const radius = width(p);
      art += state.trail.map(i => arc(radius,i*sector,(i+1)*sector+.2)).join("");
      const pencil = point(middle,radius,angleNow(p));
      art += line(middle,pencil,"circle-active")+dot(pencil,7,"circle-active");
    }
    return withBoard(art,"固定した はりと、目じるし。えんぴつの 点を 回して 円を かく","compass");
  }

  function sphereArt(p,section=state.section) {
    const origin = [p.kind==="solid" && section===null ? 160 : 92,104];
    const r = 59;
    const offset = section ?? 0;
    const rad = sectionRadius(r,offset);
    const canSeeCut = p.kind==="largest" && !stage.solo || section!==null;
    let art = '<defs><radialGradient id="circle-ball-light" cx="32%" cy="26%" r="76%"><stop stop-color="#fff"/>'+
      '<stop offset="1" stop-color="#7ca9d2"/></radialGradient></defs>'+dot(origin,r,"circle-ball");
    if (p.kind!=="solid") art += dot(origin,4,"circle-center");
    if (canSeeCut) {
      art += '<ellipse class="circle-slice" cx="'+(origin[0]+offset)+'" cy="104" rx="'+rad*.29+'" ry="'+rad+'"/>';
      art += dot([231,104],rad,"circle-outline circle-slice")+textAt([231,188],"切り口を 正面から");
    }
    if (p.kind!=="solid") art += textAt([origin[0],188],"球");
    return withBoard(art,canSeeCut ? "球の 中を 通る 面と、その 切り口を 正面から 見た 図" : "ふくらみの ある ボール",
      p.kind==="largest" && !stage.solo ? "section" : "");
  }

  const views = [["top","上から"],["side","横から"],["oblique","ななめから"]];
  function silhouetteBoard(p, view = "top") {
    const figures = [0,1].map(i => {
      const x = i ? 233 : 87;
      const y = 63;
      const sphere = i===p.correct;
      const radius = sphere ? p.ballRadius : p.tubeRadius;
      const height = p.tubeHeight;
      let art, outline;
      if (view==="top" || sphere) {
        art = dot([x,y],radius,"circle-outline");
        outline = "円の 輪郭";
      } else if (view==="side") {
        art = '<rect class="circle-outline" x="'+(x-radius)+'" y="'+(y-height/2)+
          '" width="'+2*radius+'" height="'+height+'"/>';
        outline = "四角形の 輪郭";
      } else {
        // Orthographic projection with the top tipped 30 degrees toward the viewer.
        const depth = radius*.5;
        const projectedHeight = height*Math.sqrt(3)/2;
        const top = y-projectedHeight/2;
        art = '<path class="circle-outline" d="M '+(x-radius)+' '+top+' v '+projectedHeight+
          ' a '+radius+' '+depth+' 0 0 0 '+2*radius+' 0 v '+(-projectedHeight)+' Z"/>'+
          '<ellipse class="circle-outline" cx="'+x+'" cy="'+top+'" rx="'+radius+'" ry="'+depth+'"/>';
        outline = "上に 丸い 面が 見え、両わきは まっすぐ";
      }
      return {art:art+textAt([x,128],names[i]), outline:names[i]+"は "+outline};
    });
    const label = views.find(([key])=>key===view)[1];
    return '<div class="circle-board circle-silhouettes" data-view="'+view+'">'+
      '<svg viewBox="0 0 320 145" role="img" aria-label="'+label+"。"+figures.map(item=>item.outline).join("。")+'">'+
      figures.map(item=>item.art).join("")+'</svg></div>';
  }
  function viewControls() {
    return '<div class="circle-controls circle-views" role="group" aria-label="見る 向き">'+
      views.map(([view,label])=>button("view-"+view,label,pressed((state.viewpoint??"top")===view))).join("")+'</div>';
  }

  const isBall = p => ["solid","slice","largest"].includes(p.kind);
  const picture = p => p.kind==="silhouettes" ? silhouetteBoard(p,state.viewpoint) :
    p.kind==="compass" ? compassArt(p) : isBall(p) ? sphereArt(p) : circleBoard(p);

  function toolsFor(p) {
    if (p.kind==="compass") {
      const ready = state.choice!==null;
      return button("advance","少し 回す",ready ? "" : " disabled")+
        button("reset-draw","線を けす",state.trail.length ? "" : " disabled")+
        '<span class="circle-drawing-progress">'+(state.trail.length===sectors ? "一周 できた" :
          state.trail.length ? Math.floor(state.trail.length*100/sectors)+"% かけた" : "")+'</span>';
    }
    if (stage.solo) return "";
    switch (p.kind) {
      case "radius": return button("left","左へ 回す")+button("right","右へ 回す");
      case "length": return button("split",state.split ? "直径に もどす" : "中心で 分ける",pressed(state.split));
      case "solid": case "slice": return button("cut",state.section===null ? "切り口を みる" : "球に もどす",pressed(state.section!==null));
      case "largest": return button("slice-left","左へ ずらす")+button("slice-center","中心を 通す")+button("slice-right","右へ ずらす");
      default: return "";
    }
  }

  function help(p) {
    if (stage.solo || state.done) return "";
    return button("hint",state.hint ? "ヒントを とじる" : "ヒント",' aria-expanded="'+Boolean(state.hint)+'"')+
      (state.hint ? '<div id="circle-help" class="carry-help" tabindex="-1"><p>'+
        (state.hint===1 && errors[state.issue] || hints[p.kind][state.hint-1])+'</p>'+
        (state.hint===3 && p.kind==="length" ? circleBoard(p,true) : "")+
        (state.hint===3 && p.kind==="slice" ? sphereArt(p,0).replace(/<defs>.*?<\/defs>/,"") : "")+
        (state.hint<4 ? button("more",state.hint===3 ? "べつの れい" : "つぎの ヒント") : "")+'</div>' : "");
  }

  function firstExample() {
    if (row().kind==="silhouettes") {
      const example = silhouettes(0,30,30,76);
      return [
        [()=>silhouetteBoard(example),"「上から」で 見ると、アも イも 円だね。"],
        [()=>silhouetteBoard(example,"side"),"「横から」へ。アは 円の まま。イは 四角形に 見える。"],
        [()=>silhouetteBoard(example,"oblique"),"「ななめから」でも、アの 輪郭は 円の まま。球は アだね。"],
      ];
    }
    const r=59, end=point(middle,r,0), other=point(middle,r,180);
    const outline=dot(middle,r,"circle-outline");
    const twoRadii=()=>withBoard(outline+line(middle,end,"circle-active")+line(middle,other,"circle-guide")+dot(middle),"中心から 左右の 円周まで、同じ 長さが 二つ");
    const segments=()=>withBoard(outline+line(other,end,"circle-active")+
      line(point(middle,r,-60),point(middle,r,-120),"circle-guide")+dot(middle),"中心を 通って 円の 両はしを 結ぶ 直径と、中心を 通らない 線");
    const ball=section=>()=>sphereArt({kind:"solid"},section).replace(/<defs>.*?<\/defs>/,"");
    return [
      [[()=>withBoard(outline+dot(middle),"円の 中の 中心"),"円の 中から 点を 一つ 選ぶ。"],
       [twoRadii,"点から 右と 左の ふちまでが 同じ 長さ。中心を さがす。"]],
      [[()=>withBoard(outline+line(middle,end,"circle-active")+dot(middle),"中心から 右へ のびる 半径"),"中心を 固定し、先の 点を ふちに おく。"],
       [()=>withBoard(outline+line(middle,point(middle,r,-80),"circle-active")+dot(middle),"半径を 上へ 回した 図"),"向きを 回しても、広げた 長さを 変えなければ 円周を たどる。"]],
      [[()=>withBoard(outline+dot(middle),"円の 中心の 点"),"線を えらぶ 前に、中心の 点を さがす。"],
       [segments,"ふちから ふちまでで、中心を 通るものが 直径。"]],
      [[segments,"直径18cmの 例。真ん中の 点で 二つに 分ける。"],
       [twoRadii,"左右は 同じ 長さ。18÷2で 半径は９cm。"]],
      [[()=>withBoard(outline+line(middle,end,"circle-active")+dot(middle,6,"circle-center")+dot(end,6,"circle-active"),"針を 中心、えんぴつを 円周に 置く"),"針を 真ん中に 置き、えんぴつまでの はばを 決める。"],
       [()=>withBoard(arc(r,0,85)+line(middle,point(middle,r,85),"circle-active")+dot(middle,6,"circle-center")+dot(point(middle,r,85),6,"circle-active"),"針を 動かさずに えんぴつを 回した 弧"),"針と はばは そのまま。えんぴつの 点だけを 回して いく。"]],
      [[ball(null),"ふくらみの ある 球を、まっすぐな 面で 切る。"],
       [ball(0),"切った 面を 正面から 見ると 円。球と 平らな 円を 言い分ける。"]],
    ][index];
  }

  function render(focus) {
    const p = row();
    const progress = state.results.length;
    const done = state.done;
    let body;
    if (!p) {
      body = '<h3 id="circle-prompt" tabindex="-1">れんしゅう おしまい</h3><p>一人で できた 問題 '+
        state.results.filter(level => level===0).length+' / '+progress+'</p>'+
        (stage.next ? '<a class="primary" href="#'+stage.next+'">じぶんで たしかめる</a> ' : "")+
        button("restart","はじめから");
    } else {
      const answers = choices(p).map((label,i) => button("choose-"+i,
        (state.choice===i ? '<span aria-hidden="true">✓ </span>' : '')+label,pressed(state.choice===i))).join("");
      const field = p.kind==="length" || state.keyboard ?
        '<label class="circle-answer" for="circle-value">'+(p.kind==="length" ? "答え" : "文字で 答える")+
        ' <input id="circle-value" '+(p.kind==="length" ? 'inputmode="numeric" ' : '')+
        'maxlength="22" autocomplete="off">'+(p.kind==="length" ? " cm" : "")+'</label>' : "";
      const numberPad = p.kind==="length" ? '<div class="circle-numberpad" role="group" aria-label="数字ボタン">'+
        Array.from({length:10},(_,i) => button("digit-"+((i+1)%10),String((i+1)%10))).join("")+'</div>' : "";
      const keepInstruction = !stage.solo || ["compass","silhouettes"].includes(p.kind);
      body = '<small class="carry-progress">'+(progress+1)+' / '+stage.rows.length+' もん</small>'+
        '<h3 class="carry-prompt" id="circle-prompt" tabindex="-1">'+(done ? "できたね。" : prompt(p))+'</h3>'+
        (!done && keepInstruction ? '<p class="circle-instruction">'+instructions[p.kind]+'</p>' : "")+picture(p)+
        (!done && p.kind==="silhouettes" ? viewControls() : "")+
        (done ? button("next",progress+1===stage.rows.length ? "きろくを みる" : "つぎの もんだい","","primary") :
          (answers ? '<div class="circle-options" role="group" aria-label="答えを えらぶ">'+answers+'</div>' : "")+
          '<div class="circle-controls">'+toolsFor(p)+'</div>'+
          (p.kind!=="length" ? button("keyboard",state.keyboard ? "文字入力を とじる" : "文字で 答える",' aria-expanded="'+state.keyboard+'"') : "")+
          field+numberPad+
          '<div class="circle-controls">'+button("check","たしかめる","","primary")+
          button("undo","えらび直す",(state.choice!==null || state.text) ? "" : " disabled")+'</div>')+
        '<p id="circle-status" class="carry-status" role="status">'+(errors[state.issue] || "")+'</p>'+help(p);
    }
    panel.innerHTML = '<a class="back-link" href="#circle">れんしゅうを えらぶ</a><h2 id="stage-title" tabindex="-1">'+stage.title+'</h2>'+body;
    if(p && !stage.solo && !done && !progress){
      SansuG3Examples.attach(panel.querySelector("#circle-prompt"),firstExample(),()=>{state.level=Math.max(1,state.level);save();});
      if (p.kind==="silhouettes") panel.querySelector(".g3-first-example summary").textContent =
        "べつの 立体で、見え方の みほんを 見る";
    }
    const input = panel.querySelector("#circle-value");
    if (input) input.value = state.text;
    if (focus) {
      const target = panel.querySelector("#"+focus);
      (target && !target.disabled ? target : panel.querySelector("#circle-prompt")).focus({preventScroll:true});
      if (focus!=="stage-title") document.activeElement.scrollIntoView({block:"nearest"});
    }
  }

  function choose(value) {
    if (row().kind==="compass" && state.choice!==value) {
      state.trail = [];
      state.turn = null;
    }
    Object.assign(state,{choice:value,text:"",issue:""});
  }

  function check() {
    const p = row();
    if (!p || state.done) return;
    const typed = state.text.trim();
    const selected = typed ? readAnswer(p,typed) : state.choice;
    if (p.kind==="compass" && typed && selected>=0 && selected!==null && selected!==state.choice) {
      choose(selected);
      state.text = typed;
    }
    const traced = state.trail.length===sectors;
    const validWidth = selected!==null && selected>=0;
    const code = typed && selected===null ? "format" :
      stage.solo && p.kind==="compass" && validWidth && !traced ? "turn" :
      p.kind==="silhouettes" && !state.sideSeen ? "view" : error(p,selected,traced);
    if (code) {
      const attempted = !["blank","format","turn","view"].includes(code);
      if (attempted || code==="turn" && !stage.solo) state.level = Math.max(state.level,1);
      state.issue = stage.solo && code==="turn" ? "unfinished" : stage.solo && attempted ? "retry" : code;
      save();
      if (p.kind==="compass" && typed) render("circle-check");
      else {
        panel.querySelector("#circle-status").textContent = errors[state.issue];
        if (state.hint===1) panel.querySelector("#circle-help p").textContent = errors[state.issue];
      }
      say(errors[state.issue]);
      return;
    }
    Object.assign(state,{choice:selected,done:true,issue:""});
    save();
    say(spoken());
    render("circle-next");
  }

  function rotateCompass(turn) {
    const current = angleNow(row());
    const delta = normTurn(turn-current+180)-180;
    // Only short consecutive movements leave ink. Jumping across the canvas cannot complete a circle.
    if (Math.abs(delta)>60) {
      state.turn = turn;
      return;
    }
    const low = Math.min(current,current+delta);
    const high = Math.max(current,current+delta);
    const trail = new Set(state.trail);
    for (let i=Math.ceil(low/sector); i+1<=Math.floor(high/sector); i++) trail.add(normTurn(i*sector)/sector);
    state.turn = turn;
    state.trail = [...trail];
    if (state.trail.length===sectors && ["turn","unfinished"].includes(state.issue)) state.issue = "";
  }

  function advance() {
    const current = angleNow(row());
    const start = Math.floor(current/sector)*sector;
    // Button and keyboard advance to the next visible interval.
    if (start!==current) rotateCompass(start);
    rotateCompass(normTurn(start+sector));
  }

  function showHint(level) {
    state.hint = level;
    state.level = Math.max(state.level,level);
  }

  function click(event) {
    const control = event.target.closest("button");
    if (!control?.id.startsWith("circle-")) return;
    const action = control.id.slice(7);
    let focus = control.id;
    if (action.startsWith("choose-")) choose(Number(action.slice(7)));
    else if (action.startsWith("view-")) {
      state.viewpoint = action.slice(5);
      if (state.viewpoint==="side") state.sideSeen = true;
      state.issue = "";
      say(views.find(([view])=>view===state.viewpoint)[1]+"の 図。");
    } else if (action.startsWith("digit-")) {
      state.text = (state.text+action.slice(6)).slice(0,22);
      state.issue = "";
    } else switch (action) {
      case "check": check(); return;
      case "undo": choose(null); focus = "circle-prompt"; break;
      case "advance": advance(); break;
      case "reset-draw": Object.assign(state,{trail:[],turn:null,issue:""}); focus = "circle-advance"; break;
      case "left": case "right": state.turn = normTurn(angleNow(row())+(action==="left" ? -15 : 15)); break;
      case "split": state.split = !state.split; break;
      case "cut": state.section = state.section===null ? 0 : null; break;
      case "slice-left": state.section = -39; break;
      case "slice-center": state.section = 0; break;
      case "slice-right": state.section = 39; break;
      case "hint": showHint(state.hint ? 0 : 1); if (state.hint) focus = "circle-help"; break;
      case "more": showHint(state.hint+1); focus = "circle-help"; break;
      case "keyboard":
        state.keyboard = !state.keyboard;
        if (state.keyboard) focus = "circle-value";
        else Object.assign(state,{text:"",issue:""});
        break;
      case "next": state = fresh([...state.results,state.level],state.keyboard); focus = "circle-prompt"; say(spoken()); break;
      case "restart": state = fresh([],state.keyboard); focus = "circle-prompt"; say(spoken()); break;
      default: return;
    }
    save();
    render(focus);
  }

  function coordinates(event,board) {
    const rect = board.getBoundingClientRect();
    return [(event.clientX-rect.left)*dimensions[0]/rect.width,(event.clientY-rect.top)*dimensions[1]/rect.height];
  }

  function dragStart(event) {
    const board = event.target.closest("[data-gesture]");
    if (!board || event.button!==0 || !event.isPrimary || state.done) return;
    const p = row();
    const xy = coordinates(event,board);
    if (board.dataset.gesture==="compass" && (state.choice===null ||
        distance(xy,point(middle,width(p),angleNow(p)))>26)) return;
    gesture = {id:event.pointerId,board,from:xy,last:xy,turn:state.turn,trail:state.trail,section:state.section,issue:state.issue};
    panel.setPointerCapture(event.pointerId);
  }

  function dragMove(event) {
    if (gesture?.id!==event.pointerId) return;
    const {board} = gesture;
    const xy = coordinates(event,board);
    gesture.last = xy;
    const mode = board.dataset.gesture;
    if (mode==="section") state.section = Math.max(-48,Math.min(48,xy[0]-92));
    else if (["rotate","compass"].includes(mode) && distance(xy,middle)>25) {
      const turn = normTurn(Math.atan2(xy[1]-110,xy[0]-160)*180/Math.PI);
      if (mode==="rotate") state.turn = turn;
      else traceCompass(turn);
    } else return;
    board.innerHTML = picture(row()).replace(/^<div[^>]*>|<\/div>$/g,"");
  }

  function traceCompass(turn) {
    const start = angleNow(row());
    const delta = normTurn(turn-start+180)-180;
    if (Math.abs(delta)>60) return;
    if (delta>=sector || delta<=-sector) {
      const snapped = start+Math.trunc(delta/sector)*sector;
      rotateCompass(normTurn(snapped));
    }
  }

  function dragEnd(event) {
    if (gesture?.id!==event.pointerId) return;
    const {board,from,last,turn,trail,section,issue} = gesture;
    gesture = null;
    if (event.type!=="pointerup") {
      Object.assign(state,{turn,trail,section,issue});
      render();
      return;
    }
    const p = row();
    const xy = coordinates(event,board);
    const mode = board.dataset.gesture;
    if (mode==="split") state.split = !state.split;
    if (mode==="section") state.section = Math.max(-48,Math.min(48,xy[0]-92));
    if (mode==="marks" || mode==="rotate" && distance(from,last)<14) {
      const points = p.kind==="center" ? centerPoints(p) : radiusPoints(p);
      const nearest = points.map((point,i) => ({i,d:distance(xy,point)})).sort((a,b) => a.d-b.d)[0];
      if (nearest.d<22) choose(nearest.i);
    }
    if (mode==="diameter" && distance(from,xy)>22) {
      const candidates = diameters(p).map(([a,b],i) => ({
        i,d:Math.min(Math.max(distance(from,a),distance(xy,b)),Math.max(distance(from,b),distance(xy,a))),
      })).sort((a,b) => a.d-b.d);
      if (candidates[0].d<28) choose(candidates[0].i);
    }
    save();
    render();
  }

  function input(event) {
    if (event.target.id!=="circle-value" || event.isComposing) return;
    state.text = event.target.value;
    state.issue = "";
    panel.querySelector("#circle-status").textContent = "";
    save();
  }

  function route(app, requested, speak, shouldFocus) {
    say = speak;
    gesture = null;
    const saved = load();
    app.innerHTML = '<section class="lesson-panel carry-lesson circle-lesson" aria-label="'+title+'"></section>';
    panel = app.firstElementChild;
    stage = null;
    if (requested===undefined) {
      panel.innerHTML = '<a class="back-link" href="#home">もくじへ</a><h2 id="stage-title" tabindex="-1">'+title+'</h2>'+
        '<ul class="group-menu">'+stages.map((s,i) => '<li><a href="#circle/'+(i+1)+'">'+s.title+'</a> <small>'+
        (saved[i]?.results.length || 0)+' / '+s.rows.length+'もん</small></li>').join("")+'</ul>';
      if (shouldFocus) panel.querySelector("#stage-title").focus({preventScroll:true});
      return null;
    }
    index = Math.max(0,Math.min(stages.length-1,requested));
    stage = LessonRuns.order(stages[index]);
    state = saved[index] || fresh();
    panel.addEventListener("click",click);
    panel.addEventListener("input",input);
    panel.addEventListener("compositionend",input);
    panel.addEventListener("keydown",event => {
      if (event.key==="Enter" && event.target.id==="circle-value" && !event.isComposing && event.keyCode!==229) {
        event.preventDefault();
        check();
      }
    });
    panel.addEventListener("pointerdown",dragStart);
    panel.addEventListener("pointermove",dragMove);
    panel.addEventListener("pointerup",dragEnd);
    panel.addEventListener("pointercancel",dragEnd);
    panel.addEventListener("lostpointercapture",dragEnd);
    render(shouldFocus ? "stage-title" : "");
    if (shouldFocus) say(spoken());
    return index;
  }
  return {route, spoken};
})();
