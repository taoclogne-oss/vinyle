/* =====================================================================
   FICHE GENRE · City Pop / J-Fusion
   · catalogue : nom, sous-titre et teinte du genre ;
   · scene : présente = le genre a sa scène sur l'Atlas (lieu, histoire, Sélection Tuneaway) ;
   · artistes : une ligne par artiste — Nom | décennies (5=50s … 9=90s, 0=2000s) | pays | rareté (1 pépite, 2 culte, 3 incontournable) | ambiances (n nuit, g groove, i instrumental, m mélancolique) | nom japonais (option)
   ===================================================================== */
import {defineGenre} from "./types";

export default defineGenre({
  id: "citypop",
  catalogue: {nom: "City Pop / J-Fusion", sous: "Tokyo, nuit et néons", teinte: 340},
  scene: {
    nom: "City Pop", lieu: "Tokyo", pays: "JP", ll: [139.69,35.69], annees: "1975 – 1989", acc: "#ff6b9d", photo: "tokyo", ja: true,
    histoire: [
      "Né au milieu des années 70 autour de Sugar Babe et de Haruomi Hosono, le city pop mêle soft rock, funk et jazz-fusion américains à la mélodie japonaise.",
      "Il devient la bande-son du Tokyo de la bulle économique : baladeurs, autoroutes de nuit, tours de verre.",
      "Oublié dans les années 90, il renaît en ligne dans les années 2010, porté par « Plastic Love » de Mariya Takeuchi."],
    /* Sélection Tuneaway : [artiste, titre, année de première sortie, (option) nom pour la recherche, (option) requête] */
    selection: [
      ["Sugar Babe","Songs",1975,"シュガー・ベイブ"],
      ["Haruomi Hosono","Tropical Dandy",1975,"細野晴臣"],
      ["Minako Yoshida","Flapper",1976,"吉田美奈子"],
      ["Taeko Onuki","Sunshower",1977,"大貫妙子"],
      ["Tatsuro Yamashita","Spacy",1977,"山下達郎"],
      ["Yumi Matsutoya","Surf & Snow",1980,"松任谷由実"],
      ["Miki Matsubara","Pocket Park",1980,"松原みき"],
      ["Eiichi Ohtaki","A Long Vacation",1981,"大滝詠一"],
      ["Masayoshi Takanaka","The Rainbow Goblins",1981,"高中正義"],
      ["Tatsuro Yamashita","For You",1982,"山下達郎"],
      ["Hiroshi Sato","Awakening",1982,"佐藤博"],
      ["Takako Mamiya","Love Trip",1982,"間宮貴子"],
      ["Anri","Timely!!",1983,"杏里"],
      ["Tomoko Aran","Fuyü-Kükan",1983,"亜蘭知子"],
      ["Kiyotaka Sugiyama & Omega Tribe","Aqua City",1983,"杉山清貴&オメガトライブ"],
      ["Mariya Takeuchi","Variety",1984,"竹内まりや"],
      ["Toshiki Kadomatsu","After 5 Clash",1984,"角松敏生"],
      ["Junko Ohashi","Magical",1984,"大橋純子"],
      ["Momoko Kikuchi","Adventure",1986,"菊池桃子"]]
  },
  artistes: `
Tatsuro Yamashita|78|JP|3|gn|山下達郎
Mariya Takeuchi|8|JP|3|n|竹内まりや
Toshiki Kadomatsu|8|JP|2|g|角松敏生
Junko Ohashi|78|JP|2|g|大橋純子
Taeko Onuki|78|JP|2|n|大貫妙子
Meiko Nakahara|8|JP|1|g|中原めいこ
Miki Matsubara|8|JP|2|g|松原みき
Anri|8|JP|2|g|杏里
Minako Yoshida|78|JP|2|n|吉田美奈子
Momoko Kikuchi|8|JP|1|n|菊池桃子
Haruomi Hosono|78|JP|2|ni|細野晴臣
Kiyotaka Sugiyama|8|JP|1|n|杉山清貴
Omega Tribe|8|JP|1|g|オメガトライブ
Hiroshi Sato|8|JP|1|n|佐藤博
Masayoshi Takanaka|78|JP|2|gi|高中正義
Yumi Matsutoya|78|JP|3|nm|松任谷由実
Eiichi Ohtaki|78|JP|3|ng|大滝詠一
Tomoko Aran|8|JP|1|n
Junko Yagami|78|JP|1|g|八神純子
Kingo Hamada|8|JP|1|g|濱田金吾
Hitomi Tohyama|8|JP|1|n|当山ひとみ
Makoto Matsushita|8|JP|1|n|松下誠
Yurie Kokubu|8|JP|1|ng|国分友里恵
EPO|8|JP|2|g
Piper|8|JP|1|gi|パイパー
Yasuha|8|JP|1|ng|泰葉
Rajie|7|JP|1|n|ラジ
Kaoru Akimoto|8|JP|1|n|秋元薫
Takako Mamiya|8|JP|1|n|間宮貴子
Sugar Babe|7|JP|2|g|シュガー・ベイブ
`
});
