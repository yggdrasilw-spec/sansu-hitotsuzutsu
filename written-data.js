"use strict";

(function (root, factory) {
  const data = factory();
  if (typeof module === "object" && module.exports) module.exports = data;
  else root.WrittenData = data;
})(globalThis, () => {
  const title = "たし算とひき算の筆算";
  const names = ["一","十","百","千","万"];
  const large = "tb-o3-addsub-large";
  const stages = [
    ["同じ 位を たてに そろえる","align",[[2764,385],[839,6217],[5416,72]],[large,"s2-add-column"]],
    ["3けたの たし算で くり上げる","work",[[263,529],[346,427],[175,734]],["s2-add-column","tb-o2-addsub-3simple"]],
    ["百を まとめて 千に する","work",[[587,746],[2673,1862],[4878,3566]],[large]],
    ["4けたの たし算を 書く","write",[[2734,611],[3964,2587],[7163,2879]],[large]],
    ["千の まとまりを ほどく","work",[[5168,-428],[6247,-537],[7068,-435]],[large]],
    ["つづけて くり下げる","work",[[7263,-4584],[8652,-3768],[5371,-2856]],[large]],
    ["0の 位を またいで くり下げる","work",[[7004,-386],[5001,-2768],[8040,-1657]],[large]],
    ["のこりか 合わせた 数かを 考える","story",[[3285,684,"工作で、午前に 3285まい、午後に 684まいの 色紙を 用意しました。合わせて 何まいですか。"],[4382,-756,"しおりを 4382まい 作りました。そのうち 756まいを 配りました。のこりは 何まいですか。"],[7050,-2674,"会場には 7050せき あります。2674せきに 人が すわっています。空いているのは 何せきですか。"]],[large,"tb-x2-word-op-choice"]],
    ["逆の 計算で たしかめる","verify",[[3364,751],[6702,-2186],[7865,2429]],[large]],
    ["自分で たしかめよう","solo",[[563,284],[5478,96],[2857,7644],[6397,-2185],[7542,-3656],[9006,-2389],[6002,-784,null,true],[4819,693,null,true],[3859,-617,"図書室に 本が 3859さつ あります。このうち 617さつが 貸し出し中です。貸し出して いない 本は 何さつですか。"]],[large]],
  ].map(([label,kind,pairs,topics]) => ({
    title:label,kind,topics,rows:pairs.map(([a,signed,story,verify]) => ({
      a,b:Math.abs(signed),op:signed<0?"−":"＋",story,verify:kind==="verify" || Boolean(verify),
    })),
  }));

  const independentRows = {
    1: [[187,405],[346,205],[192,726]],
    2: [[694,638],[2573,1854],[4869,3574]],
    4: [[6254,432],[7138,424],[8249,516]],
    5: [[7352,4687],[9743,4878],[6482,3657]],
    6: [[6005,247],[8002,3769],[9050,2876]],
  };
  function independent(index,row) {
    const pair=independentRows[index]?.[row];
    if (!pair) return null;
    const [a,b]=pair;
    return {a,b,op:stages[index].rows[row].op};
  }

  const digit = (n,i) => Math.floor(n / 10**i) % 10;
  const sum = p => p.op === "＋" ? p.a+p.b : p.a-p.b;
  const width = p => Math.max(...[p.a,p.b,sum(p)].map(n => String(n).length));
  const digits = (n,length) => Array.from({length},(_,i) => digit(n,i));

  // The board and the memo use the same transitions. Each exchange preserves the total.
  function plan(p) {
    const length = width(p), top = digits(p.a,length), bottom = digits(p.b,length);
    const add = p.op === "＋";
    const working = add ? top.map((n,i) => n+bottom[i]) : top.slice();
    const steps = [];
    function exchange(from,to,n,take) {
      const before = working.slice();
      working[from] -= n;
      working[to] += take;
      steps.push({type:"exchange",from,to,n,take,before,after:working.slice()});
      if (!add) steps.push({type:"memo",place:from,answer:working[from],role:"from",counts:working.slice()});
      steps.push({type:"memo",place:to,answer:add?1:working[to],role:add?"carry":"to",counts:working.slice()});
    }
    for (let i=0;i<length;i++) {
      if (add && working[i]>=10) exchange(i,i+1,10,1);
      if (!add && working[i]<bottom[i]) {
        let donor = i+1;
        while (working[donor] === 0) donor++;
        for (;donor>i;donor--) exchange(donor,donor-1,1,10);
      }
      steps.push({type:"digit",place:i,answer:add?working[i]:working[i]-bottom[i],counts:working.slice()});
    }
    return steps;
  }

  function phases(kind,p) {
    const items = [];
    if (kind==="align") items.push(...String(p.b).split("").map((number,i,all) =>
      ({type:"align",number,place:all.length-i-1})));
    if (p.story) items.push({type:"sign",answer:p.op});
    if (kind==="work" || kind==="write") items.push(...plan(p));
    else items.push({type:"total",answer:sum(p)});
    if (p.verify) items.push({type:"inverse",answer:p.op==="＋"?"−":"＋"}, {type:"check",answer:p.a});
    return items;
  }

  function parse(raw) {
    const text = String(raw).normalize("NFKC").trim().replace(/\s*(枚|まい|席|せき|冊|さつ)$/u,"").trim();
    if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(text)) return null;
    return Number(text.replaceAll(",",""));
  }

  function issue(p,q,value) {
    if (value===null) return "format";
    if (q.type==="memo") {
      if (q.role==="carry") return "carry";
      if (q.role==="from") return "donor";
      return "receiver";
    }
    if (q.type==="check") return "check";
    if (q.type==="digit" && p.op==="−" && value===Math.abs(digit(p.a,q.place)-digit(p.b,q.place))) return "borrow";
    if (q.type==="digit" && p.op==="＋" && q.place>0 && value===(digit(p.a,q.place)+digit(p.b,q.place))%10) return "carry";
    if (q.type==="digit" && value>9) return "digit";
    return "total";
  }

  const guidance = {
    format:["数字を 入れよう。","一つの 欄に 書く 数を 確かめよう。"],
    align:["一番 右が 一の位。下の数も 右から 数えよう。","同じ 大きさの まとまりを 上と下で そろえよう。"],
    group:["10こ 以上 ある 位を 見よう。","同じ 位の 10こを、左どなりの 位の 1こに まとめよう。"],
    source:["今 見ている 位と、そのとなりを 見よう。","ひき算では 0の 位からは もらえない。左へ たどって、まとまりが ある 位を さがそう。"],
    direction:["えらんだ 位の となりへ うつそう。","たし算は 10こを 左の位の1こに。ひき算は 1こを 右の位の10こに するよ。"],
    carry:["大きな まとまりが いくつ できたか 見よう。","10こを まとめたら、左の 位に 小さく 書く数は 1。"],
    donor:["わたした 元の 位を 見よう。","元の まとまりの数から、わたした 1こを へらそう。"],
    receiver:["もらった 位を 見よう。","はじめの 数に、小さい まとまり 10こを 足すよ。"],
    borrow:["引く前に、上の 段で 使う 数を 見よう。","下の数字から上の数字を 引くと、のこりに ならない。交換後の 数から 引こう。"],
    digit:["答えの 欄は、一つの 位に 数字一つ。","10こ 以上なら 左の 位へ 1こ うつし、今の 位に のこる数を 書こう。"],
    total:["一の位から、同じ 位どうしを 計算しよう。","小さい 数字を 書いた 位は、まとまりの数が 変わっているよ。"],
    sign:["求めるのは、二つを 合わせた 数？ のこり？","何が 全部か、何が その一部かを 考えよう。"],
    inverse:["計算する 前の 数に 戻る 方法を 考えよう。","合わせた 分を 引く、または 引いた 分を 足すと、元の 数に 戻るよ。"],
    check:["答えと、もとの 式の 右の 数を 使おう。","逆の計算の 結果が、もとの 式の 左の 数と 同じなら 確かめられるよ。"],
  };
  const examples = {
    align:"7421 ＋ 63 なら、4けたの数の 右はしの 1の下に 3、2の下に 6を 置く。",
    add:"3726 ＋ 1487 では、一の位の13を 十の1と 一の3に 分ける。十に 1と 書いてから 計算すると 5213。",
    sub:"6003 − 228 では、千の1を 百の10に、百の1を 十の10に、十の1を 一の10に。上の段は 5千・9百・9十・13一に なり、答えは 5775。",
    sign:"棚に 1270まい あり、345まいを 使った。残りを 出すので 1270 − 345 ＝ 925。",
    inverse:"5260 − 803 ＝ 4457。引いた803を 足しもどして、4457 ＋ 803 ＝ 5260 と なるか 確かめる。",
  };

  return {title,names,stages,independent,digit,sum,width,plan,phases,parse,issue,guidance,examples};
});
