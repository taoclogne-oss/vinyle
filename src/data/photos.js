"use strict";
/* Photos d'illustration des scènes (Unsplash, licence Unsplash). */
export const PHOTOS = {
  sax: "photo-1415201364774-f6f0bb35f28f", sax2: "photo-1503853585905-d53f628e46ac", saxmx: "photo-1499314722718-0827eb4deb71", trumpet: "photo-1511192336575-5a79af67a629",
  brass: "photo-1773872884430-780cc22ff8a3", jazzroom: "photo-1514320291840-2e0a9bf2a9ae", disco: "photo-1531971772042-d189c2021395", band: "photo-1541804627596-3b5b9ef58c93",
  violin: "photo-1465847899084-d164df4dedc6", orchestra: "photo-1719753458800-c09cfb167ac5", acoustic: "photo-1593697972672-b1c1902219e4", guitarman: "photo-1595971294624-80bcf0d7eb24",
  eguitar: "photo-1512248607101-e26c16d28749", amp: "photo-1550985616-10810253b84d", psych: "photo-1776998498869-c47517a0492e", bluesbokeh: "photo-1489602765044-5d661da88b24",
  harmonica: "photo-1649663000989-7e147d6246c9", drums: "photo-1588032786045-59cefda005c0", drums2: "photo-1524230659092-07f99a75c013", cymbal: "photo-1786729950772-b1b16803793e",
  framedrum: "photo-1787505809072-1165c710f40e", dj: "photo-1530014671970-707f86eb10f5", djbw: "photo-1530352865347-3c2e277abefe", mixer: "photo-1594623930572-300a3011d9ae",
  synth: "photo-1525362081669-2b476bb628c3", midi: "photo-1477233534935-f5e6fe7c1159", crowd: "photo-1506157786151-b8491531f063", stage: "photo-1470229722913-7c0e2dbbafd3",
  bluestage: "photo-1596131397999-bb01560efcae", concert: "photo-1459749411175-04bf5292ceea", confetti: "photo-1603910234616-3b5f4a6be2b4", silhouette: "photo-1579125305607-15279d30d370",
  hifi: "photo-1776083760846-e7faea00a6e2", stereo: "photo-1784126689440-fd3fa2ac3745", palm: "photo-1670960589837-39053e45f781", vinyl: "photo-1567093614516-849c1923e122",
  crates: "photo-1503683759663-762ec9716627", turntable: "photo-1496293455970-f8581aae0e3b", tokyo: "photo-1542051841857-5f90071e7989", tokyo2: "photo-1503899036084-c55cdd92da26",
  alley: "photo-1493515322954-4fa727e97985", lantern: "photo-1534214526114-0ea4d47b04f2", tower: "photo-1513407030348-c983a97b98d8", pub: "photo-1771153224823-13aa8651355f",
  cowboy: "photo-1779943741631-76be4946001d", elder: "photo-1764112780513-144cba517ec7", smoky: "photo-1767863835983-396aa77b84f8", hands: "photo-1762609072825-dc96e35a7568"
};
export const photoUrl = (key, w = 900) => key && PHOTOS[key] ? `https://images.unsplash.com/${PHOTOS[key]}?auto=format&fit=crop&w=${w}&q=62` : null;
