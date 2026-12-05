/* =====================================================================
   FICHE GENRE · Jazz japonais
   · catalogue : nom, sous-titre et teinte du genre ;
   · scene : présente = le genre a sa scène sur l'Atlas (lieu, histoire, Sélection Tuneaway) ;
   · artistes : une ligne par artiste — Nom | décennies (5=50s … 9=90s, 0=2000s) | pays | rareté (1 pépite, 2 culte, 3 incontournable) | ambiances (n nuit, g groove, i instrumental, m mélancolique) | nom japonais (option)
   ===================================================================== */
import {defineGenre} from "./types";

export default defineGenre({
  id: "jjazz",
  catalogue: {nom: "Jazz japonais", sous: "Tokyo, 1970", teinte: 215},
  artistes: `
Ryo Fukui|7|JP|1|ni|福居良
Sadao Watanabe|678|JP|2|ni|渡辺貞夫
Toshiko Akiyoshi|56|JP|2|i|秋吉敏子
Hiromasa Suzuki|7|JP|1|i|鈴木宏昌
Masabumi Kikuchi|7|JP|1|i|菊地雅章
Terumasa Hino|7|JP|1|g|日野皓正
Yosuke Yamashita|7|JP|1|i|山下洋輔
Isao Suzuki|7|JP|1|ni|鈴木勲
Hideo Shiraki|56|JP|1|n|白木秀雄
Masahiko Satoh|67|JP|1|i|佐藤允彦
Kazumi Watanabe|78|JP|1|g|渡辺香津美
Tsuyoshi Yamamoto|7|JP|1|ni|山本剛
Yuji Ohno|7|JP|2|g|大野雄二
`
});
