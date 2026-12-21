// Beschriftungen am Modell während der Eingriffe.
// p = Patientensprache [de, en, ar, uk, ru]; m = Fachbegriff [de, en] (übrige Sprachen nutzen p).
const L = {
  // Ohr
  earCanal: { p: ["Gehörgang", "Ear canal", "قناة الأذن", "Слуховий прохід", "Слуховой проход"], m: ["Äußerer Gehörgang", "External auditory canal"] },
  eardrum: { p: ["Trommelfell", "Eardrum", "طبلة الأذن", "Барабанна перетинка", "Барабанная перепонка"], m: ["Membrana tympanica", "Tympanic membrane"] },
  ossicles: { p: ["Gehörknöchelchen", "Hearing bones", "عظيمات السمع", "Слухові кісточки", "Слуховые косточки"], m: ["Ossicula auditus", "Ossicles"] },
  cochlea: { p: ["Hörschnecke", "Cochlea (inner ear)", "القوقعة", "Завитка", "Улитка"], m: ["Cochlea", "Cochlea"] },
  middleEar: { p: ["Mittelohr (mit Luft gefüllt)", "Middle ear (filled with air)", "الأذن الوسطى (مملوءة بالهواء)", "Середнє вухо (з повітрям)", "Среднее ухо (с воздухом)"], m: ["Paukenhöhle", "Tympanic cavity"] },
  tube: { p: ["Ohrtrompete (Belüftung)", "Eustachian tube (ventilation)", "قناة استاكيوس (التهوية)", "Слухова труба (вентиляція)", "Слуховая труба (вентиляция)"], m: ["Tuba auditiva", "Eustachian tube"] },
  nasopharynx: { p: ["Nasen-Rachen-Raum", "Back of the nose", "البلعوم الأنفي", "Носоглотка", "Носоглотка"], m: ["Nasopharynx", "Nasopharynx"] },
  fluid: { p: ["Flüssigkeit hinter dem Trommelfell", "Fluid behind the eardrum", "سائل خلف طبلة الأذن", "Рідина за перетинкою", "Жидкость за перепонкой"], m: ["Paukenerguss", "Middle ear effusion"] },
  tubeBlocked: { p: ["Ohrtrompete zugeschwollen", "Eustachian tube swollen shut", "قناة استاكيوس مسدودة", "Слухова труба набрякла", "Слуховая труба отекла"], m: ["Tubenbelüftungsstörung", "Eustachian tube dysfunction"] },
  grommet: { p: ["Paukenröhrchen", "Ear tube (grommet)", "أنبوب التهوية", "Вентиляційна трубочка", "Вентиляционная трубочка"], m: ["Paukenröhrchen", "Tympanostomy tube"] },
  tubeOut: { p: ["Nach Monaten fällt das Röhrchen von selbst heraus, das Loch schließt sich", "After some months the tube falls out by itself and the hole closes", "بعد أشهر يسقط الأنبوب من تلقاء نفسه ويلتئم الثقب", "За кілька місяців трубочка випадає сама, отвір закривається", "Через несколько месяцев трубочка выпадает сама, отверстие закрывается"], m: ["Spontane Extrusion, Trommelfell verschließt sich", "Spontaneous extrusion, the perforation closes"] },
  speculum: { p: ["Ohrtrichter", "Ear speculum", "قمع الأذن", "Вушна лійка", "Ушная воронка"], m: ["Ohrtrichter", "Ear speculum"] },
  airIn: { p: ["Luft gelangt ins Mittelohr", "Air reaches the middle ear", "الهواء يدخل الأذن الوسطى", "Повітря потрапляє в середнє вухо", "Воздух попадает в среднее ухо"] },
  // Mund und Rachen
  palate: { p: ["Gaumen", "Palate", "الحنك", "Піднебіння", "Нёбо"], m: ["Palatum", "Palate"] },
  tongue: { p: ["Zunge", "Tongue", "اللسان", "Язик", "Язык"], m: ["Lingua", "Tongue"] },
  uvula: { p: ["Zäpfchen", "Uvula", "اللهاة", "Язичок", "Язычок"], m: ["Uvula", "Uvula"] },
  tonsil: { p: ["Gaumenmandel", "Tonsil", "اللوزة", "Мигдалик", "Миндалина"], m: ["Tonsilla palatina", "Palatine tonsil"] },
  throat: { p: ["Rachen", "Throat", "البلعوم", "Глотка", "Глотка"], m: ["Pharynx", "Pharynx"] },
  nasalCavity: { p: ["Nasenhöhle", "Nasal cavity", "تجويف الأنف", "Порожнина носа", "Полость носа"], m: ["Cavitas nasi", "Nasal cavity"] },
  tonsilSwollen: { p: ["Mandel vergrößert und entzündet", "Tonsil enlarged and inflamed", "اللوزة متضخمة وملتهبة", "Мигдалик збільшений і запалений", "Миндалина увеличена и воспалена"], m: ["Tonsillenhyperplasie, Tonsillitis", "Tonsillar hypertrophy, tonsillitis"] },
  throatNarrow: { p: ["Rachen eingeengt", "Throat narrowed", "البلعوم متضيق", "Глотка звужена", "Глотка сужена"] },
  tonsilRemove: { p: ["Mandel wird herausgelöst", "Tonsil is removed", "تُزال اللوزة", "Мигдалик видаляють", "Миндалину удаляют"], m: ["Tonsillektomie", "Tonsillectomy"] },
  woundBed: { p: ["Wundfläche, heilt in 2 bis 3 Wochen", "Wound, heals in 2 to 3 weeks", "جرح يلتئم خلال 2 إلى 3 أسابيع", "Рана, загоюється за 2–3 тижні", "Рана, заживает за 2–3 недели"], m: ["Tonsillenloge", "Tonsillar fossa"] },
  throatFree: { p: ["Rachen wieder frei", "Throat is clear again", "البلعوم سالك من جديد", "Глотка знову вільна", "Глотка снова свободна"] },
  // Nase
  septum: { p: ["Nasenscheidewand", "Nasal septum", "الحاجز الأنفي", "Носова перегородка", "Носовая перегородка"], m: ["Septum nasi", "Nasal septum"] },
  concha: { p: ["Untere Nasenmuschel", "Lower turbinate", "القرين الأنفي السفلي", "Нижня носова раковина", "Нижняя носовая раковина"], m: ["Concha nasalis inferior", "Inferior turbinate"] },
  maxSinus: { p: ["Kieferhöhle", "Cheek sinus", "الجيب الفكي", "Верхньощелепна пазуха", "Верхнечелюстная пазуха"], m: ["Sinus maxillaris", "Maxillary sinus"] },
  airway: { p: ["Luftweg", "Airway", "مجرى الهواء", "Шлях повітря", "Путь воздуха"], m: ["Nasenhaupthöhle", "Nasal passage"] },
  orbit: { p: ["Augenhöhle", "Eye socket", "محجر العين", "Очна ямка", "Глазница"], m: ["Orbita", "Orbit"] },
  septumBent: { p: ["Scheidewand verbogen", "Septum is bent", "الحاجز منحرف", "Перегородка викривлена", "Перегородка искривлена"], m: ["Septumdeviation", "Septal deviation"] },
  narrow: { p: ["Engstelle: kaum Luft", "Narrow spot: hardly any air", "تضيّق: هواء قليل", "Звуження: мало повітря", "Сужение: мало воздуха"] },
  septumFix: { p: ["Scheidewand wird begradigt", "Septum is straightened", "يُقوَّم الحاجز", "Перегородку вирівнюють", "Перегородку выпрямляют"], m: ["Septumplastik", "Septoplasty"] },
  septumStraight: { p: ["Scheidewand gerade", "Septum is straight", "الحاجز مستقيم", "Перегородка рівна", "Перегородка ровная"] },
  airFree: { p: ["Luft strömt auf beiden Seiten", "Air flows on both sides", "الهواء يمر من الجهتين", "Повітря проходить з обох боків", "Воздух проходит с обеих сторон"] },
  // Nebenhöhlen
  ostium: { p: ["Öffnung zur Nase", "Opening into the nose", "فتحة إلى الأنف", "Отвір до носа", "Отверстие в нос"], m: ["Ostium, Infundibulum", "Ostium, infundibulum"] },
  ethmoid: { p: ["Siebbeinzellen", "Ethmoid cells", "الخلايا الغربالية", "Решітчасті комірки", "Решётчатые ячейки"], m: ["Cellulae ethmoidales", "Ethmoid air cells"] },
  ostiumBlocked: { p: ["Öffnung zugeschwollen", "Opening swollen shut", "الفتحة مسدودة بالتورم", "Отвір набряк і закрився", "Отверстие отекло и закрылось"], m: ["Ostiumobstruktion", "Ostial obstruction"] },
  secretion: { p: ["Sekret staut sich", "Mucus builds up", "تتجمع الإفرازات", "Слиз накопичується", "Слизь скапливается"], m: ["Sekretverhalt", "Retained secretions"] },
  ostiumWiden: { p: ["Öffnung wird erweitert", "Opening is widened", "تُوسَّع الفتحة", "Отвір розширюють", "Отверстие расширяют"], m: ["Infundibulotomie", "Infundibulotomy"] },
  endoscope: { p: ["Endoskop (durch das Nasenloch)", "Endoscope (through the nostril)", "منظار (عبر فتحة الأنف)", "Ендоскоп (через ніздрю)", "Эндоскоп (через ноздрю)"], m: ["Endoskop", "Endoscope"] },
  ostiumWide: { p: ["Öffnung dauerhaft weit", "Opening stays wide", "الفتحة تبقى واسعة", "Отвір лишається широким", "Отверстие остаётся широким"] },
  sinusFree: { p: ["Kieferhöhle belüftet", "Sinus is ventilated", "الجيب مُهوّى", "Пазуха вентилюється", "Пазуха вентилируется"] },
  // Kehlkopf
  epiglottis: { p: ["Kehldeckel", "Epiglottis", "لسان المزمار", "Надгортанник", "Надгортанник"], m: ["Epiglottis", "Epiglottis"] },
  vocalFold: { p: ["Stimmlippe", "Vocal fold", "الطية الصوتية", "Голосова складка", "Голосовая складка"], m: ["Plica vocalis", "Vocal fold"] },
  trachea: { p: ["Luftröhre", "Windpipe", "القصبة الهوائية", "Трахея", "Трахея"], m: ["Trachea", "Trachea"] },
  larynx: { p: ["Kehlkopf", "Voice box", "الحنجرة", "Гортань", "Гортань"], m: ["Larynx", "Larynx"] },
  thyroid: { p: ["Schildknorpel", "Thyroid cartilage", "الغضروف الدرقي", "Щитоподібний хрящ", "Щитовидный хрящ"], m: ["Cartilago thyroidea", "Thyroid cartilage"] },
  polyp: { p: ["Polyp", "Polyp", "سليلة", "Поліп", "Полип"], m: ["Stimmlippenpolyp", "Vocal fold polyp"] },
  gap: { p: ["Spalt: Stimme wird heiser", "Gap: the voice turns hoarse", "فجوة: يصبح الصوت مبحوحاً", "Щілина: голос хрипне", "Щель: голос хрипнет"], m: ["Glottisschlussinsuffizienz", "Incomplete glottic closure"] },
  polypRemove: { p: ["Polyp wird abgetragen", "Polyp is removed", "تُزال السليلة", "Поліп видаляють", "Полип удаляют"], m: ["Mikrolaryngoskopische Abtragung", "Microlaryngoscopic excision"] },
  foldSmooth: { p: ["Stimmlippe wieder glatt", "Vocal fold is smooth again", "الطية الصوتية ملساء من جديد", "Складка знову гладка", "Складка снова гладкая"] },
  balance: { p: ["Gleichgewichtsorgan", "Balance organ", "عضو التوازن", "Орган рівноваги", "Орган равновесия"], m: ["Canales semicirculares", "Semicircular canals"] },
  incision: { p: ["Kleiner Schnitt ins Trommelfell", "Tiny cut in the eardrum", "شق صغير في طبلة الأذن", "Маленький розріз у барабанній перетинці", "Маленький разрез в барабанной перепонке"], m: ["Parazentese", "Myringotomy"] },
  suction: { p: ["Flüssigkeit wird abgesaugt", "Fluid is suctioned out", "يُشفط السائل", "Рідину відсмоктують", "Жидкость отсасывают"], m: ["Absaugen des Ergusses", "Aspiration of the effusion"] },
  tubeInsert: { p: ["Röhrchen wird eingesetzt", "The tube is placed", "يوضع الأنبوب", "Встановлюють трубочку", "Устанавливают трубочку"], m: ["Einlage des Paukenröhrchens", "Tympanostomy tube insertion"] },
  // Mandeln: Blick in den Mund
  tonsilGrasp: { p: ["Zange fasst die Mandel", "Forceps grasp the tonsil", "ملقط يمسك اللوزة", "Щипці захоплюють мигдалик", "Щипцы захватывают миндалину"], m: ["Fassen mit der Tonsillenfasszange", "Grasping with tonsil forceps"] },
  archIncision: { p: ["Schnitt am Gaumenbogen", "Cut along the palatal arch", "شق على طول القوس الحنكي", "Розріз уздовж піднебінної дужки", "Разрез вдоль нёбной дужки"], m: ["Inzision am vorderen Gaumenbogen", "Incision along the anterior pillar"] },
  tonsilDissect: { p: ["Mandel wird samt Kapsel abgelöst", "Tonsil is peeled off with its capsule", "تُفصل اللوزة مع محفظتها", "Мигдалик відділяють разом із капсулою", "Миндалину отделяют вместе с капсулой"], m: ["Extrakapsuläre Dissektion", "Extracapsular dissection"] },
  bleedStop: { p: ["Kleine Blutungen werden verödet", "Small bleeds are sealed", "يُكوى النزف البسيط", "Дрібні кровотечі припікають", "Мелкие кровотечения прижигают"], m: ["Bipolare Koagulation", "Bipolar coagulation"] },
  otherSide: { p: ["Dann die andere Seite", "Then the other side", "ثم الجهة الأخرى", "Потім інший бік", "Затем другая сторона"], m: ["Gegenseite", "Contralateral side"] },
  fibrin: { p: ["Weißer Belag: normal beim Heilen", "White coating: normal while healing", "طبقة بيضاء: طبيعية أثناء الالتئام", "Білий наліт: нормально під час загоєння", "Белый налёт: норма при заживлении"], m: ["Fibrinbelag", "Fibrin coating"] },
  healed: { p: ["Nach 2 bis 3 Wochen verheilt", "Healed after 2 to 3 weeks", "تلتئم بعد 2 إلى 3 أسابيع", "Загоюється за 2–3 тижні", "Заживает за 2–3 недели"], m: ["Abgeheilte Tonsillenloge", "Healed tonsillar fossa"] },
  archFront: { p: ["Gaumenbogen", "Palatal arch", "القوس الحنكي", "Піднебінна дужка", "Нёбная дужка"], m: ["Arcus palatoglossus", "Palatoglossal arch"] },
  throatBack: { p: ["Rachenhinterwand", "Back wall of the throat", "الجدار الخلفي للبلعوم", "Задня стінка глотки", "Задняя стенка глотки"], m: ["Pharynxhinterwand", "Posterior pharyngeal wall"] },
  tongueBlade: { p: ["Spatel hält die Zunge unten", "Blade holds the tongue down", "خافض يثبت اللسان", "Шпатель притискає язик", "Шпатель прижимает язык"], m: ["Mundsperrer mit Zungenspatel", "Mouth gag with tongue blade"] },
  // Stimmlippen: Blick durch das Laryngoskop
  polypGrasp: { p: ["Feine Zange fasst den Polypen", "Fine forceps grasp the polyp", "ملقط دقيق يمسك السليلة", "Тонкі щипці захоплюють поліп", "Тонкие щипцы захватывают полип"], m: ["Fassen mit der Mikrozange", "Grasping with microforceps"] },
  polypCut: { p: ["Mikroschere schneidet ihn ab", "Micro-scissors cut it off", "مقص دقيق يقطعها", "Мікроножиці відрізають його", "Микроножницы отрезают его"], m: ["Abtragung mit der Mikroschere", "Excision with micro-scissors"] },
  breathTube: { p: ["Beatmungsschlauch (Narkose)", "Breathing tube (anaesthesia)", "أنبوب التنفس (تخدير)", "Дихальна трубка (наркоз)", "Дыхательная трубка (наркоз)"], m: ["Mikrolaryngealtubus", "Microlaryngeal tube"] },
  falseFold: { p: ["Taschenfalte", "False vocal fold", "الطية الدهليزية", "Шлуночкова складка", "Вестибулярная складка"], m: ["Plica vestibularis", "Vestibular fold"] },
  muscleSafe: { p: ["Muskel bleibt unberührt", "The muscle is left untouched", "تبقى العضلة سليمة", "М’яз не зачіпають", "Мышцу не затрагивают"], m: ["M. vocalis geschont", "Vocalis muscle preserved"] },
  // Nebenhöhlen: Blick durch das Endoskop
  turbMiddle: { p: ["Mittlere Nasenmuschel", "Middle turbinate", "القرين الأنفي الأوسط", "Середня носова раковина", "Средняя носовая раковина"], m: ["Concha nasalis media", "Middle turbinate"] },
  uncinate: { p: ["Knochenplättchen vor der Öffnung", "Thin bone plate in front of the opening", "صفيحة عظمية رقيقة أمام الفتحة", "Тонка кісткова пластинка перед отвором", "Тонкая костная пластинка перед отверстием"], m: ["Processus uncinatus", "Uncinate process"] },
  uncRemove: { p: ["Plättchen wird entfernt", "The plate is removed", "تُزال الصفيحة", "Пластинку видаляють", "Пластинку удаляют"], m: ["Uncinektomie", "Uncinectomy"] },
  turbPush: { p: ["Muschel wird sanft zur Seite gedrückt", "Turbinate is gently pushed aside", "يُدفع القرين برفق جانباً", "Раковину обережно відсувають", "Раковину аккуратно отодвигают"], m: ["Medialisierung der mittleren Muschel", "Medialisation of the middle turbinate"] },
  pusOut: { p: ["Eitriges Sekret läuft aus", "Pus drains out", "يخرج إفراز قيحي", "Витікає гнійний секрет", "Вытекает гнойный секрет"], m: ["Pus im mittleren Nasengang", "Pus in the middle meatus"] },
  suctionNose: { p: ["Sekret wird abgesaugt", "Mucus is suctioned", "تُشفط الإفرازات", "Секрет відсмоктують", "Секрет отсасывают"], m: ["Absaugen", "Suction"] },
  septumWall: { p: ["Nasenscheidewand", "Nasal septum", "الحاجز الأنفي", "Носова перегородка", "Носовая перегородка"], m: ["Septum nasi", "Nasal septum"] },
  // Nasenscheidewand
  septumIncision: { p: ["Schnitt innen im Naseneingang", "Cut inside the nostril", "شق داخل فتحة الأنف", "Розріз усередині ніздрі", "Разрез внутри ноздри"], m: ["Hemitransfixionsschnitt", "Hemitransfixion incision"] },
  mucosaLift: { p: ["Schleimhaut wird vom Knorpel gelöst", "Lining is lifted off the cartilage", "تُفصل البطانة عن الغضروف", "Слизову відшаровують від хряща", "Слизистую отслаивают от хряща"], m: ["Elevation des Mukoperichondriums", "Elevation of the mucoperichondrium"] },
  crookedOut: { p: ["Verbogenes Stück wird entnommen", "The bent piece is taken out", "تُنزع القطعة المنحنية", "Вигнутий фрагмент видаляють", "Искривлённый фрагмент удаляют"], m: ["Resektion der Deviation", "Resection of the deviated part"] },
  straightBack: { p: ["Begradigt wieder eingesetzt", "Put back in straight", "تُعاد مستقيمة", "Повертають рівним", "Возвращают ровным"], m: ["Reimplantation des begradigten Knorpels", "Reinsertion of straightened cartilage"] },
  layBack: { p: ["Schleimhaut wird zurückgelegt und genäht", "Lining is laid back and stitched", "تُعاد البطانة وتُخاط", "Слизову повертають і зшивають", "Слизистую возвращают и сшивают"], m: ["Readaptation, Durchstichnähte", "Readaptation, quilting sutures"] },
  splints: { p: ["Weiche Schienen für einige Tage", "Soft splints for a few days", "جبائر طرية لبضعة أيام", "М’які шини на кілька днів", "Мягкие шины на несколько дней"], m: ["Septumschienen", "Septal splints"] },
  cartilage: { p: ["Knorpel", "Cartilage", "غضروف", "Хрящ", "Хрящ"], m: ["Cartilago septi nasi", "Septal cartilage"] },
  mucosa: { p: ["Schleimhaut", "Lining (mucosa)", "البطانة المخاطية", "Слизова оболонка", "Слизистая оболочка"], m: ["Mukoperichondrium", "Mucoperichondrium"] },
  airBoth: { p: ["Luft strömt auf beiden Seiten", "Air flows on both sides", "يتدفق الهواء من الجهتين", "Повітря проходить з обох боків", "Воздух проходит с обеих сторон"] },
};
const IDX = { de: 0, en: 1, ar: 2, uk: 3, ru: 4 };
export function labelText(key, lang, level) {
  const e = L[key];
  if (!e) return key;
  const i = IDX[lang] ?? 0;
  if (level === "medical" && e.m && i < 2) return e.m[i];
  return e.p[i];
}
export const LABEL_KEYS = Object.keys(L);
