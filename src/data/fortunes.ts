import type { FortuneEntry } from "../types";

// 全50本ロット（大吉7 / 中吉10 / 吉12 / 小吉9 / 末吉7 / 凶4 / 大凶1）
// 日本の神社の定番8項目（願望・待人・失物・旅行・商売・学問・恋愛・病気）
export const OMIKUJI_LOT: readonly FortuneEntry[] = [
  {
    "no": 1,
    "rank": "大吉",
    "theme": "gold",
    "summary": "朝日さす峯に立ち、四方開けて滞りなし。誠を尽くせば願うこと悉く実る。",
    "items": {
      "ganbou": "思いのままに叶う",
      "machibito": "早く来る　吉報あり",
      "usemono": "必ず出る　高き所",
      "ryokou": "大いによし　東が吉",
      "shoubai": "利益多し　進めてよし",
      "gakumon": "大いに進む　安心せよ",
      "renai": "誠意通じ良縁結ぶ",
      "yamai": "平癒す　案ずることなし"
    }
  },
  {
    "no": 2,
    "rank": "中吉",
    "theme": "vermilion",
    "summary": "春風ゆるやかに吹き、道おのずから整う。急がず歩めば良き便り届く。",
    "items": {
      "ganbou": "ほどなく叶う　焦るな",
      "machibito": "来る　少し遅れる",
      "usemono": "出る　身近を探せ",
      "ryokou": "よし　連れあらば尚よし",
      "shoubai": "利あり　堅実がよし",
      "gakumon": "勉めれば成果あり",
      "renai": "誠実を尽くせば叶う",
      "yamai": "長引くが次第に治る"
    }
  },
  {
    "no": 3,
    "rank": "吉",
    "theme": "amber",
    "summary": "空晴れ水澄み、穏やかなる時なり。日々の務めを疎かにせざれば福増す。",
    "items": {
      "ganbou": "信ずれば叶う",
      "machibito": "遅けれど来る",
      "usemono": "出る　家の内を探せ",
      "ryokou": "障りなし　計画を大切に",
      "shoubai": "まずまず　無理をすな",
      "gakumon": "基礎を固めればよし",
      "renai": "穏やかに育めばよし",
      "yamai": "養生すれば治る"
    }
  },
  {
    "no": 4,
    "rank": "小吉",
    "theme": "sage",
    "summary": "静かなる雨、土を潤すに似たり。今は大きく動かず足元を固むべし。",
    "items": {
      "ganbou": "急がねば叶う",
      "machibito": "便りあり　来るは遅し",
      "usemono": "出がたし　気長に待て",
      "ryokou": "近場なればよし",
      "shoubai": "薄利なれど損なし",
      "gakumon": "油断せず復習せよ",
      "renai": "言葉少なきが吉",
      "yamai": "軽けれど無理禁物"
    }
  },
  {
    "no": 5,
    "rank": "中吉",
    "theme": "vermilion",
    "summary": "雲の切れ間より光差し、迷い次第に晴る。人の助けを素直に受けよ。",
    "items": {
      "ganbou": "人の助力で叶う",
      "machibito": "思いがけず早く来る",
      "usemono": "出る　棚の陰を見よ",
      "ryokou": "南の方角が吉",
      "shoubai": "次第に利が増す",
      "gakumon": "良き師に恵まれる",
      "renai": "素直に想いを伝えよ",
      "yamai": "治る　医師を信じよ"
    }
  },
  {
    "no": 6,
    "rank": "吉",
    "theme": "amber",
    "summary": "川の流れ滑らかにして争いなし。欲を張らず分を守らば心安らぐ。",
    "items": {
      "ganbou": "控目に願えば叶う",
      "machibito": "来る　約束を違えるな",
      "usemono": "出る　忘れた頃に見つかる",
      "ryokou": "よし　荷物に注意",
      "shoubai": "値上げは急ぐな",
      "gakumon": "落ち着いて臨めばよし",
      "renai": "気配りあれば実る",
      "yamai": "安静にせば全快す"
    }
  },
  {
    "no": 7,
    "rank": "大吉",
    "theme": "gold",
    "summary": "七つの星並びて夜道を照らす。思いも寄らぬ縁より大きなる幸招く。",
    "items": {
      "ganbou": "存分に叶う　感謝せよ",
      "machibito": "吉報とともに来る",
      "usemono": "ほどなく出る　北の隅",
      "ryokou": "何処へ行くも大吉",
      "shoubai": "商機到来　大いに利あり",
      "gakumon": "思い通りの首尾なり",
      "renai": "理想の相手と結ばれる",
      "yamai": "快癒す　気分晴れやか"
    }
  },
  {
    "no": 8,
    "rank": "小吉",
    "theme": "sage",
    "summary": "軒下の陽だまり、穏やかなれど風冷たし。小さな喜びを大切にせよ。",
    "items": {
      "ganbou": "半分叶いて満足せよ",
      "machibito": "遅れて便りのみあり",
      "usemono": "出にくい　隅々見よ",
      "ryokou": "急ぎ旅は控えよ",
      "shoubai": "売るはよし　買うは待て",
      "gakumon": "地道に重ねればよし",
      "renai": "焦らねば良縁あり",
      "yamai": "養生を怠るな"
    }
  },
  {
    "no": 9,
    "rank": "中吉",
    "theme": "vermilion",
    "summary": "新しき筆を下ろすによき日なり。志高く持ちて励まば道おのずと開く。",
    "items": {
      "ganbou": "努力次第で叶う",
      "machibito": "来る　良き話あり",
      "usemono": "出る　書物や紙の間",
      "ryokou": "学びの旅なればよし",
      "shoubai": "新しき試みに利あり",
      "gakumon": "大きく伸びる時なり",
      "renai": "誠意を示せば進む",
      "yamai": "次第に快方へ向かう"
    }
  },
  {
    "no": 10,
    "rank": "吉",
    "theme": "amber",
    "summary": "池の面静かにして月影鮮やかなり。騒がず澄んだ心で判断すべし。",
    "items": {
      "ganbou": "静かに待てば叶う",
      "machibito": "遅く来る　焦るべからず",
      "usemono": "出る　水辺の近くを見よ",
      "ryokou": "よし　天候に気を配れ",
      "shoubai": "手堅く進めば利益あり",
      "gakumon": "集中すれば成就す",
      "renai": "急展開なし　誠を保て",
      "yamai": "長引けど治る"
    }
  },
  {
    "no": 11,
    "rank": "中吉",
    "theme": "vermilion",
    "summary": "並び立つ二本杉、風雨を分け合う。一人に拘らず和を貴べば吉。",
    "items": {
      "ganbou": "力を合わせれば叶う",
      "machibito": "連れ添いて来る",
      "usemono": "出る　人に尋ねよ",
      "ryokou": "二人旅なれば大吉",
      "shoubai": "協同の商いよし",
      "gakumon": "友と励めば上達す",
      "renai": "相性よし　心を開け",
      "yamai": "早めの手当てで治る"
    }
  },
  {
    "no": 12,
    "rank": "小吉",
    "theme": "sage",
    "summary": "古き時計の刻み確かにして狂いなし。派手を好まず約束を守りてよし。",
    "items": {
      "ganbou": "時をかければ叶う",
      "machibito": "遅し　気長に待て",
      "usemono": "出るが手間どる",
      "ryokou": "遠出は後日になせ",
      "shoubai": "損もなければ大益もなし",
      "gakumon": "コツコツ勉めればよし",
      "renai": "誠実さだけが頼りなり",
      "yamai": "生活を整えれば治る"
    }
  },
  {
    "no": 13,
    "rank": "凶",
    "theme": "sumi",
    "summary": "空模様やや暗く、急ぐほど道を違えやすし。今は控えよ、時を待てば好転す。",
    "items": {
      "ganbou": "叶い難し　時を改めよ",
      "machibito": "来ず　便りも遅る",
      "usemono": "出がたし　今は諦めよ",
      "ryokou": "見合わせるが賢明なり",
      "shoubai": "損あり　新規は控えよ",
      "gakumon": "雑念多し　立て直せ",
      "renai": "今は動かぬがよし",
      "yamai": "慎重に養生せよ"
    }
  },
  {
    "no": 14,
    "rank": "吉",
    "theme": "amber",
    "summary": "隙間風やがて春風に転ず。わだかまりを解き、柔らかな一言を添えよ。",
    "items": {
      "ganbou": "やがて叶う　和を保て",
      "machibito": "来る　遅くとも吉",
      "usemono": "出る　戸口のあたり",
      "ryokou": "西の方角はよし",
      "shoubai": "利あり　信義を重んぜよ",
      "gakumon": "疑問を解けば進む",
      "renai": "仲直りの好機なり",
      "yamai": "気鬱を晴らせば治る"
    }
  },
  {
    "no": 15,
    "rank": "中吉",
    "theme": "vermilion",
    "summary": "夕茜、稲穂を黄金に染める。過ぎし日の誠がようやく形を成す時なり。",
    "items": {
      "ganbou": "首尾よく叶う",
      "machibito": "来る　喜び事あり",
      "usemono": "出る　低い所を探せ",
      "ryokou": "よし　旧友を訪ねよ",
      "shoubai": "実りあり　欲張るな",
      "gakumon": "これまでの努力が結実す",
      "renai": "温かな縁へと進む",
      "yamai": "治る　体力戻りつつあり"
    }
  },
  {
    "no": 16,
    "rank": "大吉",
    "theme": "gold",
    "summary": "順風帆に満ちて大海へ船出する勢い。迷いを断ち正道を行けば大成就。",
    "items": {
      "ganbou": "必ず叶う　堂々と進め",
      "machibito": "速やかに来る",
      "usemono": "すぐ出る　人の手より戻る",
      "ryokou": "大吉　遠き地も障りなし",
      "shoubai": "大いに栄え利あり",
      "gakumon": "飛躍の時　自信を持て",
      "renai": "良き縁に恵まれ実る",
      "yamai": "速やかに全快す"
    }
  },
  {
    "no": 17,
    "rank": "末吉",
    "theme": "indigo",
    "summary": "冬の蕾いまだ固けれど春は遠からず。今を耐え養わば後に栄えあり。",
    "items": {
      "ganbou": "今は叶わず　後に叶う",
      "machibito": "遅けれど来る",
      "usemono": "後になって出る",
      "ryokou": "今月は控えよ　後はよし",
      "shoubai": "初め損あれど後に益あり",
      "gakumon": "遅れを取り戻す時なり",
      "renai": "急ぐな　春を待て",
      "yamai": "長引くが次第に良し"
    }
  },
  {
    "no": 18,
    "rank": "小吉",
    "theme": "sage",
    "summary": "小川のせせらぎ澄み、暮らしに潤いあり。過分を望まず丁寧を心がけよ。",
    "items": {
      "ganbou": "小さき願いより叶う",
      "machibito": "来るは遅けれど無事なり",
      "usemono": "出やすい　衣類の中を見よ",
      "ryokou": "日帰りなればよし",
      "shoubai": "小利あり　堅く守れ",
      "gakumon": "暗記より理解に努めよ",
      "renai": "控えめなるが吉",
      "yamai": "疲れを溜めず休め"
    }
  },
  {
    "no": 19,
    "rank": "吉",
    "theme": "amber",
    "summary": "水鏡澄みて我が心を映す。他人の目より自らの良心に従えば平穏なり。",
    "items": {
      "ganbou": "誠なれば叶う",
      "machibito": "来る　ただし長居せず",
      "usemono": "出る　南の方を見よ",
      "ryokou": "よし　一人で静かに",
      "shoubai": "常連を大切にせよ",
      "gakumon": "得意を伸ばせば吉",
      "renai": "本心を偽らねばよし",
      "yamai": "飲食を慎めば治る"
    }
  },
  {
    "no": 20,
    "rank": "中吉",
    "theme": "vermilion",
    "summary": "提灯の明かり連なりて夜を払う。人に徳を施せば巡り巡りて我に戻る。",
    "items": {
      "ganbou": "善行を積めば叶う",
      "machibito": "遅れず来る　頼もしい",
      "usemono": "出る　知人に尋ねよ",
      "ryokou": "縁起よき旅となる",
      "shoubai": "評判高まり客集う",
      "gakumon": "人に教えることで伸びる",
      "renai": "紹介に良縁潜む",
      "yamai": "良き医師に会い治る"
    }
  },
  {
    "no": 21,
    "rank": "末吉",
    "theme": "indigo",
    "summary": "朝霧立ち込めて先を見通し難し。遠きを憂うな、一歩先のみ確かなれ。",
    "items": {
      "ganbou": "急には叶わぬ　時を待て",
      "machibito": "遅し　道中障りあり",
      "usemono": "出にくい　時が経つを待て",
      "ryokou": "延期するが無難なり",
      "shoubai": "辛抱の後に芽が出る",
      "gakumon": "焦らず一から見直せ",
      "renai": "今は様子を見守れ",
      "yamai": "養生長くとも快復す"
    }
  },
  {
    "no": 22,
    "rank": "大吉",
    "theme": "gold",
    "summary": "陰陽よく調和し、心身ともに満たさる。謙遜忘れざれば幸い長く続く。",
    "items": {
      "ganbou": "ことごとく叶う",
      "machibito": "嬉しき報せと来る",
      "usemono": "出る　明るく開けた所",
      "ryokou": "どこへ行くも障りなし",
      "shoubai": "売買ともに大吉なり",
      "gakumon": "努力が百花繚乱と咲く",
      "renai": "心通い合い末永し",
      "yamai": "心配なし　すぐ治る"
    }
  },
  {
    "no": 23,
    "rank": "吉",
    "theme": "amber",
    "summary": "畳の目整い、乱れなき家内なり。身の回りを清めれば良き風通る。",
    "items": {
      "ganbou": "整理を遂げれば叶う",
      "machibito": "来る　少し待たさる",
      "usemono": "出る　引き出しの奥",
      "ryokou": "準備万端なればよし",
      "shoubai": "帳面を整えれば利あり",
      "gakumon": "丁寧な筆記が功を奏す",
      "renai": "誠実な相手とならよし",
      "yamai": "睡眠を整えれば治る"
    }
  },
  {
    "no": 24,
    "rank": "小吉",
    "theme": "sage",
    "summary": "石段を一つずつ踏みしめるが如し。飛ばして登るな、着実こそ一番近し。",
    "items": {
      "ganbou": "少しずつ叶いゆく",
      "machibito": "遅れて届く便りあり",
      "usemono": "すぐには出ぬが後に出る",
      "ryokou": "近隣の社寺参りはよし",
      "shoubai": "守りを固めてよし",
      "gakumon": "日々の積み重ねが肝要",
      "renai": "慌てねば心通う",
      "yamai": "大事に至らず養生せよ"
    }
  },
  {
    "no": 25,
    "rank": "中吉",
    "theme": "vermilion",
    "summary": "橋のたもとで風向き変わる。旧きを離れ新しき縁に臨むによき折なり。",
    "items": {
      "ganbou": "思い切れば叶う",
      "machibito": "来る　良き転機を運ぶ",
      "usemono": "出る　道すがらを見よ",
      "ryokou": "川を渡る旅が吉",
      "shoubai": "販路を広げて利あり",
      "gakumon": "新分野に挑めば吉",
      "renai": "新しき出会いに光あり",
      "yamai": "快方に向かい安心す"
    }
  },
  {
    "no": 26,
    "rank": "末吉",
    "theme": "indigo",
    "summary": "落葉積もりて肥やしとなる。目下の不調も、やがて大きなる力へと転ず。",
    "items": {
      "ganbou": "今は早し　秋頃より叶う",
      "machibito": "来ずとも無事の報あり",
      "usemono": "出がたし　忘れた頃に出る",
      "ryokou": "控えよ　秋ならよし",
      "shoubai": "堪え忍べば後に利あり",
      "gakumon": "今は復習に専念せよ",
      "renai": "心を磨き時を待て",
      "yamai": "長引くも根気よく養生せよ"
    }
  },
  {
    "no": 27,
    "rank": "大吉",
    "theme": "gold",
    "summary": "令和九年丁未の灯火、静かに万物を照らす。誠を貫く者に大いなる実りあり。",
    "items": {
      "ganbou": "望み通りに叶う",
      "machibito": "必ず来る　喜べ",
      "usemono": "必ず出る　案ずるな",
      "ryokou": "よし　良き景色に逢う",
      "shoubai": "盛大に栄える時なり",
      "gakumon": "志すところ成就す",
      "renai": "深く温かな縁を結ぶ",
      "yamai": "速やかに癒え健やかなる"
    }
  },
  {
    "no": 28,
    "rank": "吉",
    "theme": "amber",
    "summary": "言の葉ひとつに温もり宿る。争いを避け、柔らぎを以て人に接すればよし。",
    "items": {
      "ganbou": "言葉を慎めば叶う",
      "machibito": "来る　夕刻になりやすい",
      "usemono": "出る　机の下を探せ",
      "ryokou": "よし　道中おだやか",
      "shoubai": "口約束は避け書面にせよ",
      "gakumon": "読み書きに励めば吉",
      "renai": "優しき一言が縁を結ぶ",
      "yamai": "冷えを避け養生せよ"
    }
  },
  {
    "no": 29,
    "rank": "凶",
    "theme": "sumi",
    "summary": "心の糸もつれやすく、慌てて引くほど固くなる。手を休めて静まれ。",
    "items": {
      "ganbou": "叶い難し　心を鎮めよ",
      "machibito": "来ず　行き違いあり",
      "usemono": "出がたし　落ち着いて探せ",
      "ryokou": "危うし　時を移せ",
      "shoubai": "投機や大口は控えよ",
      "gakumon": "集中欠く　睡眠を取れ",
      "renai": "口論のもと　言葉控えよ",
      "yamai": "早めの静養を要す"
    }
  },
  {
    "no": 30,
    "rank": "小吉",
    "theme": "sage",
    "summary": "雨だれ石を穿つが如し。わずかなる工夫の積み重ねが、心身を健やかにす。",
    "items": {
      "ganbou": "粘り強く進めば叶う",
      "machibito": "遅し　焦るなかれ",
      "usemono": "出る　物陰を丁寧に",
      "ryokou": "雨支度を整えればよし",
      "shoubai": "地道な取引は益あり",
      "gakumon": "一つずつ苦手を潰せ",
      "renai": "誠意は遅れて届く",
      "yamai": "平癒へ向かう　冷やすな"
    }
  },
  {
    "no": 31,
    "rank": "中吉",
    "theme": "vermilion",
    "summary": "見知らぬ里に良き風吹く。一歩外へ踏み出せば、思わぬ知見と縁を得る。",
    "items": {
      "ganbou": "動くことで叶う",
      "machibito": "遠方より来る",
      "usemono": "出る　旅先や外出先",
      "ryokou": "大いによし　北東が吉",
      "shoubai": "遠方の取引に利あり",
      "gakumon": "見聞を広げれば実る",
      "renai": "旅先や出先に縁あり",
      "yamai": "転地療養や休養で治る"
    }
  },
  {
    "no": 32,
    "rank": "末吉",
    "theme": "indigo",
    "summary": "夕暮れの坂道、緩やかに登りゆく。息切れする前に小休止を取れば安泰。",
    "items": {
      "ganbou": "遅れて叶う　焦りは損",
      "machibito": "遅けれど必ず来る",
      "usemono": "出にくけれど後に見ゆ",
      "ryokou": "余裕ある日程ならよし",
      "shoubai": "後半になりて盛り返す",
      "gakumon": "根気を失わねば届く",
      "renai": "時間をかけて育め",
      "yamai": "長引くが快方へ転ず"
    }
  },
  {
    "no": 33,
    "rank": "吉",
    "theme": "amber",
    "summary": "三拍子よく揃い、結び目おのずと解ける。迷い多き時は数を絞るがよし。",
    "items": {
      "ganbou": "欲張らず一つに絞れば叶う",
      "machibito": "来る　約束通り",
      "usemono": "出る　三つ目の引き出し",
      "ryokou": "よし　程よい距離が吉",
      "shoubai": "利あり　値を見直せ",
      "gakumon": "繰り返し読めば覚える",
      "renai": "節度を守れば円満",
      "yamai": "治る　養生を続けよ"
    }
  },
  {
    "no": 34,
    "rank": "小吉",
    "theme": "sage",
    "summary": "冬の陽だまりに身を委ねて英気を養え。攻むるより守りを堅くする年。",
    "items": {
      "ganbou": "控えめならほどよく叶う",
      "machibito": "来ずとも無事なり",
      "usemono": "出る　布団や座具の側",
      "ryokou": "湯治や休息の旅よし",
      "shoubai": "現状維持を良しとせよ",
      "gakumon": "無理せず基礎を保て",
      "renai": "急がず親睦を深めよ",
      "yamai": "温めて休めば治る"
    }
  },
  {
    "no": 35,
    "rank": "大凶",
    "theme": "sumi",
    "summary": "闇もっとも深き時なれど、これより後は暁へ昇るのみ。慎みて時を待てば必ず好転す。",
    "items": {
      "ganbou": "今は控えよ　時至りて開く",
      "machibito": "来ず　身を修めて待て",
      "usemono": "出がたし　執着を捨てよ",
      "ryokou": "控えよ　遠出は見合わせよ",
      "shoubai": "拡大を控え守りに徹せよ",
      "gakumon": "心を落ち着け基本に戻れ",
      "renai": "今は慎め　我が身を磨け",
      "yamai": "油断せず養生せよ　案ずな"
    }
  },
  {
    "no": 36,
    "rank": "大吉",
    "theme": "gold",
    "summary": "澄み渡る蒼穹に連凧舞う。一の善事が次の幸を呼び、栄えいよいよ増す。",
    "items": {
      "ganbou": "思うがままに成就す",
      "machibito": "早く来る　連れあり",
      "usemono": "すぐ出る　東の方",
      "ryokou": "大吉　高き場所がよし",
      "shoubai": "利益大きく信用増す",
      "gakumon": "目覚ましい進歩あり",
      "renai": "周囲の祝福を受け結ぶ",
      "yamai": "速やかに癒え気力充つ"
    }
  },
  {
    "no": 37,
    "rank": "吉",
    "theme": "amber",
    "summary": "古き書を紐解けば今の答えあり。新しきを求める前に手元を見返せ。",
    "items": {
      "ganbou": "旧きに学べば叶う",
      "machibito": "懐かしき人より来る",
      "usemono": "出る　古き箱の中",
      "ryokou": "旧跡や故郷が吉",
      "shoubai": "得意先を守れば利あり",
      "gakumon": "過去の復習に実りあり",
      "renai": "昔なじみの縁温まる",
      "yamai": "持病は養生で落ち着く"
    }
  },
  {
    "no": 38,
    "rank": "凶",
    "theme": "sumi",
    "summary": "肩の荷やや重し、見栄を張るほど歩み鈍る。力を抜き素直に頼るが吉。",
    "items": {
      "ganbou": "今は通らず　心を緩めよ",
      "machibito": "遅れて来ず　連絡待て",
      "usemono": "出がたし　人に尋ねよ",
      "ryokou": "控えよ　無理をするな",
      "shoubai": "張り合えば損をする",
      "gakumon": "知ったかぶりは危うし",
      "renai": "強がりを捨てれば好転す",
      "yamai": "過労を戒め養生せよ"
    }
  },
  {
    "no": 39,
    "rank": "末吉",
    "theme": "indigo",
    "summary": "潮いまだ満ちざれど、音なく水位上がる。騒がず備えを整えて機を待て。",
    "items": {
      "ganbou": "今は叶わねど後に叶う",
      "machibito": "遅く来る　気長に待て",
      "usemono": "出にくい　時を待て",
      "ryokou": "計画のみ整えておけ",
      "shoubai": "準備に徹せば後に利あり",
      "gakumon": "土台作りが実を結ぶ",
      "renai": "今は誠実に距離を保て",
      "yamai": "気長に養生せば治る"
    }
  },
  {
    "no": 40,
    "rank": "吉",
    "theme": "amber",
    "summary": "湯呑みに茶柱立つほどの小さき兆し。周囲の機微を察すれば幸おのずと寄る。",
    "items": {
      "ganbou": "気配りを忘れねば叶う",
      "machibito": "来る　長話になる",
      "usemono": "出る　台所のあたり",
      "ryokou": "よし　土産が福を呼ぶ",
      "shoubai": "細やかな奉仕で利増す",
      "gakumon": "聞き上手になれば伸びる",
      "renai": "さりげなき優しさ吉",
      "yamai": "軽快す　食べ過ぎ注意"
    }
  },
  {
    "no": 41,
    "rank": "中吉",
    "theme": "vermilion",
    "summary": "朱印鮮やかに押さるる節目の時。積み重ねし誠が世に認められ道開く。",
    "items": {
      "ganbou": "確かな手応えで叶う",
      "machibito": "来る　良き証しあり",
      "usemono": "出る　文箱や鞄の中",
      "ryokou": "参拝や祝いの旅が吉",
      "shoubai": "契約事によき日なり",
      "gakumon": "試験や審査は順調なり",
      "renai": "真剣な交際へと進む",
      "yamai": "治る　心配に及ばず"
    }
  },
  {
    "no": 42,
    "rank": "末吉",
    "theme": "indigo",
    "summary": "遠くの雷鳴、やがて雨となりて地に恵む。慌てて騒がず静かに見極めよ。",
    "items": {
      "ganbou": "後日に叶う　急ぐべからず",
      "machibito": "遅れて届く便りあり",
      "usemono": "出がたし　気長に探せ",
      "ryokou": "天候を見て判断せよ",
      "shoubai": "値動き激し　慎重に",
      "gakumon": "焦る心を抑え励め",
      "renai": "誤解を解く時を待て",
      "yamai": "油断なく養生を続けよ"
    }
  },
  {
    "no": 43,
    "rank": "小吉",
    "theme": "sage",
    "summary": "小鉢の草木に毎朝ひと匙の水を注ぐ如し。細やかな誠を絶やすな。",
    "items": {
      "ganbou": "小より大へと少しずつ叶う",
      "machibito": "遅けれど心温まる便り",
      "usemono": "出る　窓辺や植木の側",
      "ryokou": "静かな自然の旅よし",
      "shoubai": "地道な商いにて安定す",
      "gakumon": "毎日の短時間学習が吉",
      "renai": "穏やかな絆を大切に",
      "yamai": "休養を取れば癒える"
    }
  },
  {
    "no": 44,
    "rank": "凶",
    "theme": "sumi",
    "summary": "厄を落とす節目の札なり。今は慎みて旧きを払い、反転の時を静かに待て。",
    "items": {
      "ganbou": "今は控えよ　厄払い後よし",
      "machibito": "来ず　焦らず時を待て",
      "usemono": "出がたし　清めて忘れるべし",
      "ryokou": "見合わせよ　家にいるが吉",
      "shoubai": "散財を戒め堅く守れ",
      "gakumon": "心を入れ替え出直せば吉",
      "renai": "一呼吸置けば好転す",
      "yamai": "早めに見せ養生せよ"
    }
  },
  {
    "no": 45,
    "rank": "吉",
    "theme": "amber",
    "summary": "暖簾をくぐれば笑い声絶えず。飾らぬ交わりの中に良き道しるべあり。",
    "items": {
      "ganbou": "人の和に助けられ叶う",
      "machibito": "賑やかに来る",
      "usemono": "出る　居間の隅を探せ",
      "ryokou": "よし　食の恵みあり",
      "shoubai": "人柄が客を呼び利あり",
      "gakumon": "語らう中に気づきあり",
      "renai": "気さくな笑顔が縁を結ぶ",
      "yamai": "心軽やかになれば治る"
    }
  },
  {
    "no": 46,
    "rank": "末吉",
    "theme": "indigo",
    "summary": "夕立過ぎれば舗道なお清らか。一時的な遅れを嘆かず、晴れた先を見よ。",
    "items": {
      "ganbou": "一度滞りて後に叶う",
      "machibito": "予定より遅れて来る",
      "usemono": "後からひょっこり出る",
      "ryokou": "道中の変更に備えよ",
      "shoubai": "中頃より流れ好転す",
      "gakumon": "失敗より学べば必ず伸びる",
      "renai": "雨降って地固まる兆し",
      "yamai": "一進一退なれど治る"
    }
  },
  {
    "no": 47,
    "rank": "中吉",
    "theme": "vermilion",
    "summary": "筆先軽やかに踊り、新しき芽吹きあり。思い立ちしことを形にすれば吉。",
    "items": {
      "ganbou": "工夫を凝らせば叶う",
      "machibito": "来る　新しき話あり",
      "usemono": "出る　文房具の近く",
      "ryokou": "名所を巡る旅よし",
      "shoubai": "新製品や新案に利あり",
      "gakumon": "創造の力冴えわたる",
      "renai": "素直な表現が心掴む",
      "yamai": "気分転換も養生なり"
    }
  },
  {
    "no": 48,
    "rank": "小吉",
    "theme": "sage",
    "summary": "夕暮れの帰り道、小さき灯りに心和む。足るを知らば日々おのずと豊かなり。",
    "items": {
      "ganbou": "身の丈を知れば叶う",
      "machibito": "遅れて来たりて安堵す",
      "usemono": "出る　玄関の辺り",
      "ryokou": "近き温泉や町歩きよし",
      "shoubai": "堅実な利益にて満足せよ",
      "gakumon": "復習を疎かにすべからず",
      "renai": "日常の感謝を忘れず",
      "yamai": "冷えに注意し養生せよ"
    }
  },
  {
    "no": 49,
    "rank": "吉",
    "theme": "amber",
    "summary": "紐を正して結べばほどけず。やり残せし事を納めれば次の幸い整う。",
    "items": {
      "ganbou": "締めくくり良ければ叶う",
      "machibito": "来る　約束は確かなり",
      "usemono": "出る　結びし袋の中",
      "ryokou": "帰路の安全を心がけよ",
      "shoubai": "清算を丁寧にせば益あり",
      "gakumon": "総仕上げに最適の時",
      "renai": "誠意を以てけじめをつけよ",
      "yamai": "回復順調なり　無理すな"
    }
  },
  {
    "no": 50,
    "rank": "大吉",
    "theme": "gold",
    "summary": "五十番、万事満ちて次なる春を開く大尾なり。感謝を胸に堂々と歩み出せ。",
    "items": {
      "ganbou": "大いに叶う　喜び重なる",
      "machibito": "必ず来る　吉報を携う",
      "usemono": "必ず出る　手元に戻る",
      "ryokou": "万方よし　晴れやかな旅",
      "shoubai": "大吉　富も信用も満つ",
      "gakumon": "集大成となり誉れあり",
      "renai": "円満にして末永く栄ゆ",
      "yamai": "全快す　息災安穏なり"
    }
  }
];

export function getFortuneByNo(no: number): FortuneEntry | undefined {
  return OMIKUJI_LOT.find((entry) => entry.no === no);
}
