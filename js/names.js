// Namen der Strukturen. Fachsprache = lateinische Nomenklatur (in allen Sprachen gleich),
// Patientensprache = Alltagsname je Sprache. Fehlt ein Alltagsname (ar/uk/ru), wird der lateinische
// Name mit einer Gruppenbezeichnung gezeigt.
// Schlüssel: englischer Name aus BodyParts3D ohne Seitenangabe, klein geschrieben.
// Wert: [Latein, Deutsch, Englisch, Arabisch, Ukrainisch, Russisch]

export const NAMES = {
  // Haut und Ohr
  "skin": ["Cutis", "Haut", "Skin", "الجلد", "Шкіра", "Кожа"],
  "eyebrow": ["Supercilium", "Augenbraue", "Eyebrow", "الحاجب", "Брова", "Бровь"],
  "lip": ["Labia oris", "Lippen", "Lips", "الشفتان", "Губи", "Губы"],
  "external ear": ["Auricula", "Ohrmuschel", "Outer ear", "صيوان الأذن", "Вушна раковина", "Ушная раковина"],
  // Schädel
  "frontal bone": ["Os frontale", "Stirnbein", "Forehead bone", "العظم الجبهي", "Лобова кістка", "Лобная кость"],
  "parietal bone": ["Os parietale", "Scheitelbein", "Parietal bone (top of skull)", "العظم الجداري", "Тім'яна кістка", "Теменная кость"],
  "temporal bone": ["Os temporale", "Schläfenbein", "Temporal bone (around the ear)", "العظم الصدغي", "Скронева кістка", "Височная кость"],
  "occipital bone": ["Os occipitale", "Hinterhauptbein", "Back-of-head bone", "العظم القذالي", "Потилична кістка", "Затылочная кость"],
  "sphenoid bone": ["Os sphenoidale", "Keilbein", "Sphenoid bone (skull base)", "العظم الوتدي", "Клиноподібна кістка", "Клиновидная кость"],
  "ethmoid": ["Os ethmoidale", "Siebbein", "Ethmoid bone (between the eyes)", "العظم الغربالي", "Решітчаста кістка", "Решётчатая кость"],
  "maxilla": ["Maxilla", "Oberkiefer", "Upper jaw", "الفك العلوي", "Верхня щелепа", "Верхняя челюсть"],
  "mandible": ["Mandibula", "Unterkiefer", "Lower jaw", "الفك السفلي", "Нижня щелепа", "Нижняя челюсть"],
  "zygomatic bone": ["Os zygomaticum", "Jochbein", "Cheekbone", "عظم الوجنة", "Вилична кістка", "Скуловая кость"],
  "nasal bone": ["Os nasale", "Nasenbein", "Nasal bone", "عظم الأنف", "Носова кістка", "Носовая кость"],
  "palatine bone": ["Os palatinum", "Gaumenbein", "Palate bone", "عظم الحنك", "Піднебінна кістка", "Нёбная кость"],
  "lacrimal bone": ["Os lacrimale", "Tränenbein", "Lacrimal bone", "العظم الدمعي", "Слізна кістка", "Слёзная кость"],
  "vomer": ["Vomer", "Pflugscharbein (hinterer Teil der Nasenscheidewand)", "Vomer (rear part of the nasal septum)", "عظم الميكعة (الجزء الخلفي من الحاجز الأنفي)", "Леміш (задня частина носової перегородки)", "Сошник (задняя часть носовой перегородки)"],
  "hyoid bone": ["Os hyoideum", "Zungenbein", "Hyoid bone (tongue bone)", "العظم اللامي", "Під'язикова кістка", "Подъязычная кость"],
  // Wirbelsäule
  "atlas": ["Atlas (C1)", "Erster Halswirbel (Atlas)", "First neck vertebra (atlas)", "الفقرة العنقية الأولى (الأطلس)", "Перший шийний хребець (атлант)", "Первый шейный позвонок (атлант)"],
  "axis": ["Axis (C2)", "Zweiter Halswirbel (Axis)", "Second neck vertebra (axis)", "الفقرة العنقية الثانية (المحور)", "Другий шийний хребець (аксис)", "Второй шейный позвонок (аксис)"],
  "third cervical vertebra": ["Vertebra cervicalis III", "Dritter Halswirbel", "Third neck vertebra", "الفقرة العنقية الثالثة", "Третій шийний хребець", "Третий шейный позвонок"],
  "fourth cervical vertebra": ["Vertebra cervicalis IV", "Vierter Halswirbel", "Fourth neck vertebra", "الفقرة العنقية الرابعة", "Четвертий шийний хребець", "Четвёртый шейный позвонок"],
  "fifth cervical vertebra": ["Vertebra cervicalis V", "Fünfter Halswirbel", "Fifth neck vertebra", "الفقرة العنقية الخامسة", "П'ятий шийний хребець", "Пятый шейный позвонок"],
  "sixth cervical vertebra": ["Vertebra cervicalis VI", "Sechster Halswirbel", "Sixth neck vertebra", "الفقرة العنقية السادسة", "Шостий шийний хребець", "Шестой шейный позвонок"],
  "seventh cervical vertebra": ["Vertebra cervicalis VII", "Siebter Halswirbel", "Seventh neck vertebra", "الفقرة العنقية السابعة", "Сьомий шийний хребець", "Седьмой шейный позвонок"],
  "intervertebral disk of axis": ["Discus intervertebralis C2/3", "Bandscheibe C2/3", "Spinal disc C2/3", "القرص الفقري C2/3", "Міжхребцевий диск C2/3", "Межпозвоночный диск C2/3"],
  "intervertebral disk of third cervical vertebra": ["Discus intervertebralis C3/4", "Bandscheibe C3/4", "Spinal disc C3/4", "القرص الفقري C3/4", "Міжхребцевий диск C3/4", "Межпозвоночный диск C3/4"],
  "intervertebral disk of fourth cervical vertebra": ["Discus intervertebralis C4/5", "Bandscheibe C4/5", "Spinal disc C4/5", "القرص الفقري C4/5", "Міжхребцевий диск C4/5", "Межпозвоночный диск C4/5"],
  "intervertebral disk of fifth cervical vertebra": ["Discus intervertebralis C5/6", "Bandscheibe C5/6", "Spinal disc C5/6", "القرص الفقري C5/6", "Міжхребцевий диск C5/6", "Межпозвоночный диск C5/6"],
  "intervertebral disk of sixth cervical vertebra": ["Discus intervertebralis C6/7", "Bandscheibe C6/7", "Spinal disc C6/7", "القرص الفقري C6/7", "Міжхребцевий диск C6/7", "Межпозвоночный диск C6/7"],
  // Nase
  "septal nasal cartilage": ["Cartilago septi nasi", "Nasenscheidewand (Knorpel)", "Nasal septum (cartilage)", "الحاجز الأنفي (الغضروف)", "Носова перегородка (хрящ)", "Носовая перегородка (хрящ)"],
  "lateral nasal cartilage": ["Cartilago nasi lateralis", "Seitlicher Nasenknorpel", "Side cartilage of the nose", "غضروف الأنف الجانبي", "Бічний хрящ носа", "Боковой хрящ носа"],
  "major alar cartilage": ["Cartilago alaris major", "Nasenflügelknorpel", "Nostril cartilage", "غضروف جناح الأنف", "Хрящ крила носа", "Хрящ крыла носа"],
  "inferior nasal concha": ["Concha nasalis inferior", "Untere Nasenmuschel", "Lower turbinate", "القرين الأنفي السفلي", "Нижня носова раковина", "Нижняя носовая раковина"],
  // Mund und Rachen
  "tongue": ["Lingua", "Zunge", "Tongue", "اللسان", "Язик", "Язык"],
  "gingiva of upper jaw": ["Gingiva maxillae", "Zahnfleisch (oben)", "Gums (upper)", "اللثة العلوية", "Ясна (верхні)", "Дёсны (верхние)"],
  "gingiva of lower jaw": ["Gingiva mandibulae", "Zahnfleisch (unten)", "Gums (lower)", "اللثة السفلية", "Ясна (нижні)", "Дёсны (нижние)"],
  "uvular muscle": ["M. uvulae", "Gaumenzäpfchen", "Uvula", "اللهاة", "Піднебінний язичок", "Нёбный язычок"],
  "levator veli palatini": ["M. levator veli palatini", "Gaumensegelheber", "Soft palate lifter muscle", "العضلة الرافعة لشراع الحنك", "М'яз, що піднімає м'яке піднебіння", "Мышца, поднимающая мягкое нёбо"],
  "tensor veli palatini": ["M. tensor veli palatini", "Gaumensegelspanner (öffnet die Ohrtrompete)", "Soft palate tensor (opens the ear tube)", "العضلة الموترة لشراع الحنك (تفتح قناة استاكيوس)", "М'яз-натягувач м'якого піднебіння (відкриває слухову трубу)", "Мышца, напрягающая мягкое нёбо (открывает слуховую трубу)"],
  "palatopharyngeus": ["M. palatopharyngeus", "Hinterer Gaumenbogen", "Rear palatal arch", "القوس الحنكي الخلفي", "Задня піднебінна дужка", "Задняя нёбная дужка"],
  "salpingopharyngeus": ["M. salpingopharyngeus", "Tuben-Rachen-Muskel", "Tube-to-throat muscle"],
  "stylopharyngeus": ["M. stylopharyngeus", "Griffel-Rachen-Muskel", "Stylopharyngeus (throat lifter)"],
  "superior pharyngeal constrictor": ["M. constrictor pharyngis superior", "Oberer Schlundschnürer (Rachenwand)", "Upper throat constrictor (throat wall)", "العضلة العاصرة العلوية للبلعوم (جدار البلعوم)", "Верхній м'яз-стискач глотки (стінка глотки)", "Верхний сжиматель глотки (стенка глотки)"],
  "middle pharyngeal constrictor": ["M. constrictor pharyngis medius", "Mittlerer Schlundschnürer (Rachenwand)", "Middle throat constrictor (throat wall)", "العضلة العاصرة الوسطى للبلعوم", "Середній м'яз-стискач глотки", "Средний сжиматель глотки"],
  "inferior pharyngeal constrictor": ["M. constrictor pharyngis inferior", "Unterer Schlundschnürer (Rachenwand)", "Lower throat constrictor (throat wall)", "العضلة العاصرة السفلية للبلعوم", "Нижній м'яз-стискач глотки", "Нижний сжиматель глотки"],
  "pharyngeal raphe": ["Raphe pharyngis", "Rachennaht", "Throat seam"],
  "pterygomandibular raphe": ["Raphe pterygomandibularis", "Flügel-Unterkiefer-Band", "Pterygomandibular band"],
  "genioglossus": ["M. genioglossus", "Kinn-Zungen-Muskel", "Chin-to-tongue muscle"],
  "hyoglossus": ["M. hyoglossus", "Zungenbein-Zungen-Muskel", "Hyoid-to-tongue muscle"],
  "sublingual gland": ["Glandula sublingualis", "Unterzungen-Speicheldrüse", "Salivary gland under the tongue", "الغدة اللعابية تحت اللسان", "Під'язикова слинна залоза", "Подъязычная слюнная железа"],
  "submandibular gland": ["Glandula submandibularis", "Unterkiefer-Speicheldrüse", "Salivary gland under the jaw", "الغدة اللعابية تحت الفك", "Підщелепна слинна залоза", "Подчелюстная слюнная железа"],
  "esophagus": ["Oesophagus", "Speiseröhre", "Food pipe (esophagus)", "المريء", "Стравохід", "Пищевод"],
  // Kehlkopf
  "thyroid cartilage": ["Cartilago thyroidea", "Schildknorpel (Adamsapfel)", "Thyroid cartilage (Adam's apple)", "الغضروف الدرقي (تفاحة آدم)", "Щитоподібний хрящ (кадик)", "Щитовидный хрящ (кадык)"],
  "cricoid cartilage": ["Cartilago cricoidea", "Ringknorpel", "Ring cartilage", "الغضروف الحلقي", "Перснеподібний хрящ", "Перстневидный хрящ"],
  "arytenoid cartilage": ["Cartilago arytenoidea", "Stellknorpel (bewegt die Stimmlippe)", "Arytenoid cartilage (moves the vocal fold)", "الغضروف الطرجهالي (يحرك الطية الصوتية)", "Черпакуватий хрящ (рухає голосову складку)", "Черпаловидный хрящ (двигает голосовую складку)"],
  "corniculate cartilage": ["Cartilago corniculata", "Hörnchenknorpel", "Corniculate cartilage"],
  "cuneiform cartilage": ["Cartilago cuneiformis", "Keilknorpel", "Cuneiform cartilage"],
  "epiglottis": ["Epiglottis", "Kehldeckel", "Epiglottis (lid of the voice box)", "لسان المزمار", "Надгортанник", "Надгортанник"],
  "vocal ligament": ["Lig. vocale", "Stimmband", "Vocal cord", "الحبل الصوتي", "Голосова зв'язка", "Голосовая связка"],
  "vocalis": ["M. vocalis", "Stimmmuskel", "Vocal muscle", "العضلة الصوتية", "Голосовий м'яз", "Голосовая мышца"],
  "trachea": ["Trachea", "Luftröhre", "Windpipe", "القصبة الهوائية", "Трахея", "Трахея"],
  "conus elasticus": ["Conus elasticus", "Elastische Kehlkopfmembran", "Elastic membrane of the voice box"],
  "aryepiglotticus": ["M. aryepiglotticus", "Kehldeckel-Stellknorpel-Muskel", "Aryepiglottic muscle"],
  "lateral crico-arytenoid": ["M. cricoarytenoideus lateralis", "Stimmritzenschließer (seitlich)", "Vocal fold closer (side)"],
  "posterior crico-arytenoid": ["M. cricoarytenoideus posterior", "Stimmritzenöffner („Postikus“)", "Vocal fold opener", "العضلة التي تفتح المزمار", "М'яз, що відкриває голосову щілину", "Мышца, открывающая голосовую щель"],
  "oblique arytenoid": ["M. arytenoideus obliquus", "Schräger Stellknorpelmuskel", "Oblique arytenoid muscle"],
  "transverse arytenoid": ["M. arytenoideus transversus", "Querer Stellknorpelmuskel", "Transverse arytenoid muscle"],
  "thyro-arytenoid": ["M. thyroarytenoideus", "Schildknorpel-Stellknorpel-Muskel", "Thyroarytenoid muscle"],
  "oblique part of cricothyroid": ["M. cricothyroideus (Pars obliqua)", "Stimmbandspanner (schräger Teil)", "Vocal cord tensor (oblique part)"],
  "straight part of cricothyroid": ["M. cricothyroideus (Pars recta)", "Stimmbandspanner (gerader Teil)", "Vocal cord tensor (straight part)"],
  "thyrohyoid membrane": ["Membrana thyrohyoidea", "Membran zwischen Schildknorpel und Zungenbein", "Membrane between voice box and hyoid"],
  "lateral thyrohyoid ligament": ["Lig. thyrohyoideum laterale", "Seitliches Schildknorpel-Zungenbein-Band", "Lateral thyrohyoid ligament"],
  "median thyrohyoid ligament": ["Lig. thyrohyoideum medianum", "Mittleres Schildknorpel-Zungenbein-Band", "Median thyrohyoid ligament"],
  "median cricothyroid ligament": ["Lig. cricothyroideum medianum", "Band zwischen Ring- und Schildknorpel (Koniotomie-Stelle)", "Cricothyroid ligament (emergency airway site)"],
  "hyo-epiglottic ligament": ["Lig. hyoepiglotticum", "Zungenbein-Kehldeckel-Band", "Hyoepiglottic ligament"],
  "thyro-epiglottic ligament": ["Lig. thyroepiglotticum", "Schildknorpel-Kehldeckel-Band", "Thyroepiglottic ligament"],
  "stylohyoid ligament": ["Lig. stylohyoideum", "Griffelfortsatz-Zungenbein-Band", "Stylohyoid ligament"],
  // Halsmuskeln
  // Gesichts- und Kaumuskeln (Netze aus Z-Anatomy)
  "masseter": ["M. masseter", "Kaumuskel", "Chewing muscle (masseter)", "العضلة الماضغة", "Жувальний м'яз", "Жевательная мышца"],
  "temporalis": ["M. temporalis", "Schläfenmuskel (Kaumuskel)", "Temple muscle (for chewing)", "العضلة الصدغية (عضلة مضغ)", "Скроневий м'яз (жувальний)", "Височная мышца (жевательная)"],
  "medial pterygoid": ["M. pterygoideus medialis", "Innerer Flügelmuskel (Kaumuskel)", "Inner pterygoid muscle (for chewing)", "العضلة الجناحية الإنسية (عضلة مضغ)", "Присередній крилоподібний м'яз (жувальний)", "Медиальная крыловидная мышца (жевательная)"],
  "lateral pterygoid": ["M. pterygoideus lateralis", "Äußerer Flügelmuskel (Kaumuskel)", "Outer pterygoid muscle (for chewing)", "العضلة الجناحية الوحشية (عضلة مضغ)", "Бічний крилоподібний м'яз (жувальний)", "Латеральная крыловидная мышца (жевательная)"],
  "buccinator": ["M. buccinator", "Wangenmuskel", "Cheek muscle", "العضلة المبوقة (عضلة الخد)", "Щічний м'яз", "Щёчная мышца"],
  "orbicularis oris": ["M. orbicularis oris", "Mundringmuskel", "Muscle around the mouth", "العضلة الدويرية الفموية", "Коловий м'яз рота", "Круговая мышца рта"],
  "orbicularis oculi": ["M. orbicularis oculi", "Augenringmuskel (schließt das Lid)", "Muscle around the eye (closes the eyelid)", "العضلة الدويرية العينية (تغلق الجفن)", "Коловий м'яз ока (заплющує повіку)", "Круговая мышца глаза (закрывает веко)"],
  "frontalis": ["M. occipitofrontalis, Venter frontalis", "Stirnmuskel", "Forehead muscle", "العضلة الجبهية", "Лобовий м'яз", "Лобная мышца"],
  "occipitalis": ["M. occipitofrontalis, Venter occipitalis", "Hinterhauptmuskel", "Back-of-head muscle", "العضلة القذالية", "Потиличний м'яз", "Затылочная мышца"],
  "temporoparietalis": ["M. temporoparietalis", "Schläfen-Scheitel-Muskel", "Muscle above the ear", "العضلة الصدغية الجدارية", "Скронево-тім'яний м'яз", "Височно-теменная мышца"],
  "corrugator supercilii": ["M. corrugator supercilii", "Augenbrauenrunzler", "Frowning muscle", "العضلة المغضنة للحاجب", "М'яз, що зморщує брову", "Мышца, сморщивающая бровь"],
  "procerus": ["M. procerus", "Nasenwurzelmuskel", "Muscle at the bridge of the nose", "العضلة الناحلة (عند جذر الأنف)", "М'яз гордіїв (біля перенісся)", "Мышца гордецов (у переносицы)"],
  "nasalis": ["M. nasalis", "Nasenmuskel", "Nose muscle", "العضلة الأنفية", "Носовий м'яз", "Носовая мышца"],
  "depressor septi nasi": ["M. depressor septi nasi", "Nasenscheidewand-Senker", "Muscle below the nose", "العضلة الخافضة لحاجز الأنف", "М'яз, що опускає перегородку носа", "Мышца, опускающая перегородку носа"],
  "levator nasolabialis": ["M. levator labii superioris alaeque nasi", "Heber von Oberlippe und Nasenflügel", "Lifter of upper lip and nostril", "العضلة الرافعة للشفة العلوية وجناح الأنف", "М'яз, що піднімає верхню губу і крило носа", "Мышца, поднимающая верхнюю губу и крыло носа"],
  "levator labii superioris": ["M. levator labii superioris", "Oberlippenheber", "Upper lip lifter", "العضلة الرافعة للشفة العلوية", "М'яз, що піднімає верхню губу", "Мышца, поднимающая верхнюю губу"],
  "levator anguli oris": ["M. levator anguli oris", "Mundwinkelheber", "Lifter of the corner of the mouth", "العضلة الرافعة لزاوية الفم", "М'яз, що піднімає кут рота", "Мышца, поднимающая угол рта"],
  "zygomaticus major": ["M. zygomaticus major", "Großer Jochbeinmuskel (Lachmuskel)", "Large cheekbone muscle (smiling)", "العضلة الوجنية الكبيرة (عضلة الابتسام)", "Великий виличний м'яз (м'яз усмішки)", "Большая скуловая мышца (мышца улыбки)"],
  "zygomaticus minor": ["M. zygomaticus minor", "Kleiner Jochbeinmuskel", "Small cheekbone muscle", "العضلة الوجنية الصغيرة", "Малий виличний м'яз", "Малая скуловая мышца"],
  "risorius": ["M. risorius", "Lachmuskel", "Grinning muscle", "العضلة الضاحكة", "М'яз сміху", "Мышца смеха"],
  "depressor anguli oris": ["M. depressor anguli oris", "Mundwinkelsenker", "Muscle that lowers the corner of the mouth", "العضلة الخافضة لزاوية الفم", "М'яз, що опускає кут рота", "Мышца, опускающая угол рта"],
  "depressor labii inferioris": ["M. depressor labii inferioris", "Unterlippensenker", "Lower lip depressor", "العضلة الخافضة للشفة السفلية", "М'яз, що опускає нижню губу", "Мышца, опускающая нижнюю губу"],
  "mentalis": ["M. mentalis", "Kinnmuskel", "Chin muscle", "العضلة الذقنية", "Підборідний м'яз", "Подбородочная мышца"],
  "sternocleidomastoid": ["M. sternocleidomastoideus", "Kopfwender (großer Halsmuskel)", "Head-turning muscle (large neck muscle)", "العضلة القصية الترقوية الخشائية (عضلة تدوير الرأس)", "Грудинно-ключично-соскоподібний м'яз (повертає голову)", "Грудино-ключично-сосцевидная мышца (поворачивает голову)"],
  "digastric": ["M. digastricus", "Zweibäuchiger Muskel (Mundöffner)", "Digastric muscle (opens the mouth)"],
  "mylohyoid": ["M. mylohyoideus", "Mundbodenmuskel", "Floor-of-mouth muscle", "عضلة قاع الفم", "М'яз дна порожнини рота", "Мышца дна полости рта"],
  "geniohyoid": ["M. geniohyoideus", "Kinn-Zungenbein-Muskel", "Chin-to-hyoid muscle"],
  "stylohyoid": ["M. stylohyoideus", "Griffel-Zungenbein-Muskel", "Stylohyoid muscle"],
  "omohyoid": ["M. omohyoideus", "Schulter-Zungenbein-Muskel", "Shoulder-to-hyoid muscle"],
  "sternohyoid": ["M. sternohyoideus", "Brustbein-Zungenbein-Muskel", "Breastbone-to-hyoid muscle"],
  "sternothyroid": ["M. sternothyroideus", "Brustbein-Schildknorpel-Muskel", "Breastbone-to-voice-box muscle"],
  "thyrohyoid": ["M. thyrohyoideus", "Schildknorpel-Zungenbein-Muskel", "Voice-box-to-hyoid muscle"],
  "scalenus anterior": ["M. scalenus anterior", "Vorderer Treppenmuskel", "Front scalene muscle"],
  "scalenus medius": ["M. scalenus medius", "Mittlerer Treppenmuskel", "Middle scalene muscle"],
  "scalenus posterior": ["M. scalenus posterior", "Hinterer Treppenmuskel", "Rear scalene muscle"],
  "longus capitis": ["M. longus capitis", "Langer Kopfmuskel", "Long head muscle"],
  "superior oblique part of longus colli": ["M. longus colli (Pars obliqua superior)", "Langer Halsmuskel (oberer Teil)", "Long neck muscle (upper part)"],
  "inferior oblique part of longus colli": ["M. longus colli (Pars obliqua inferior)", "Langer Halsmuskel (unterer Teil)", "Long neck muscle (lower part)"],
  "vertical intermediate part of longus colli": ["M. longus colli (Pars recta)", "Langer Halsmuskel (mittlerer Teil)", "Long neck muscle (middle part)"],
  "rectus capitis anterior": ["M. rectus capitis anterior", "Vorderer gerader Kopfmuskel", "Front straight head muscle"],
  "rectus capitis lateralis": ["M. rectus capitis lateralis", "Seitlicher gerader Kopfmuskel", "Side straight head muscle"],
  "rectus capitis posterior major": ["M. rectus capitis posterior major", "Großer hinterer gerader Kopfmuskel", "Large rear straight head muscle"],
  "rectus capitis posterior minor": ["M. rectus capitis posterior minor", "Kleiner hinterer gerader Kopfmuskel", "Small rear straight head muscle"],
  "obliquus capitis inferior": ["M. obliquus capitis inferior", "Unterer schräger Kopfmuskel", "Lower oblique head muscle"],
  "obliquus capitis superior": ["M. obliquus capitis superior", "Oberer schräger Kopfmuskel", "Upper oblique head muscle"],
  "splenius capitis": ["M. splenius capitis", "Riemenmuskel des Kopfes", "Splenius muscle of the head"],
  "splenius cervicis": ["M. splenius cervicis", "Riemenmuskel des Halses", "Splenius muscle of the neck"],
  "semispinalis capitis": ["M. semispinalis capitis", "Halbdornmuskel des Kopfes (Nackenmuskel)", "Semispinalis muscle of the head (nape)"],
  "semispinalis cervicis": ["M. semispinalis cervicis", "Halbdornmuskel des Halses", "Semispinalis muscle of the neck"],
  "longissimus capitis": ["M. longissimus capitis", "Längster Muskel des Kopfes", "Longissimus muscle of the head"],
  "longissimus cervicis": ["M. longissimus cervicis", "Längster Muskel des Halses", "Longissimus muscle of the neck"],
  "spinalis": ["M. spinalis", "Dornmuskel", "Spinalis muscle"],
  "cervical rotator": ["Mm. rotatores cervicis", "Halswirbel-Drehmuskeln", "Neck rotator muscles"],
  "anterior cervical intertransversarii": ["Mm. intertransversarii anteriores cervicis", "Vordere Zwischenquerfortsatzmuskeln", "Front intertransverse muscles"],
  "posterior cervical intertransversarii": ["Mm. intertransversarii posteriores cervicis", "Hintere Zwischenquerfortsatzmuskeln", "Rear intertransverse muscles"],
  "interspinales cervicis": ["Mm. interspinales cervicis", "Zwischendornmuskeln des Halses", "Interspinal muscles of the neck"],
  // Auge
  "sclera": ["Sclera", "Augapfel (Lederhaut)", "Eyeball (white of the eye)", "مقلة العين (الصلبة)", "Очне яблуко (склера)", "Глазное яблоко (склера)"],
  "cornea": ["Cornea", "Hornhaut", "Cornea", "القرنية", "Рогівка", "Роговица"],
  "iris": ["Iris", "Regenbogenhaut", "Iris", "القزحية", "Райдужка", "Радужка"],
  "lens": ["Lens", "Linse", "Lens", "العدسة", "Кришталик", "Хрусталик"],
  "lacrimal gland": ["Glandula lacrimalis", "Tränendrüse", "Tear gland", "الغدة الدمعية", "Слізна залоза", "Слёзная железа"],
  "lacrimal sac": ["Saccus lacrimalis", "Tränensack", "Tear sac", "الكيس الدمعي", "Слізний мішок", "Слёзный мешок"],
  "nasolacrimal duct": ["Ductus nasolacrimalis", "Tränennasengang", "Tear duct to the nose", "القناة الدمعية الأنفية", "Нососльозова протока", "Носослёзный проток"],
  "superior rectus": ["M. rectus superior", "Oberer gerader Augenmuskel", "Upper straight eye muscle"],
  "inferior rectus": ["M. rectus inferior", "Unterer gerader Augenmuskel", "Lower straight eye muscle"],
  "medial rectus": ["M. rectus medialis", "Innerer gerader Augenmuskel", "Inner straight eye muscle"],
  "lateral rectus": ["M. rectus lateralis", "Äußerer gerader Augenmuskel", "Outer straight eye muscle"],
  "superior oblique": ["M. obliquus superior", "Oberer schräger Augenmuskel", "Upper oblique eye muscle"],
  "inferior oblique": ["M. obliquus inferior", "Unterer schräger Augenmuskel", "Lower oblique eye muscle"],
  "levator palpebrae superioris": ["M. levator palpebrae superioris", "Lidheber", "Eyelid lifter"],
  "tarsal plate of upper eyelid": ["Tarsus superior", "Lidplatte (Oberlid)", "Eyelid plate (upper)"],
  "tarsal plate of lower eyelid": ["Tarsus inferior", "Lidplatte (Unterlid)", "Eyelid plate (lower)"],

  // Schematische Ergänzungen (nicht Teil des Datensatzes)
  "x ear canal": ["Meatus acusticus externus", "Gehörgang", "Ear canal", "قناة الأذن", "Слуховий прохід", "Слуховой проход"],
  "x eardrum": ["Membrana tympanica", "Trommelfell", "Eardrum", "طبلة الأذن", "Барабанна перетинка", "Барабанная перепонка"],
  "x malleus": ["Malleus", "Hammer (Gehörknöchelchen)", "Hammer (ear bone)", "المطرقة (عظيمة السمع)", "Молоточок (слухова кісточка)", "Молоточек (слуховая косточка)"],
  "x incus": ["Incus", "Amboss (Gehörknöchelchen)", "Anvil (ear bone)", "السندان (عظيمة السمع)", "Коваделко (слухова кісточка)", "Наковальня (слуховая косточка)"],
  "x stapes": ["Stapes", "Steigbügel (Gehörknöchelchen)", "Stirrup (ear bone)", "الركاب (عظيمة السمع)", "Стремінце (слухова кісточка)", "Стремечко (слуховая косточка)"],
  "x cochlea": ["Cochlea", "Hörschnecke", "Cochlea (hearing organ)", "القوقعة", "Завитка", "Улитка"],
  "x semicircular canals": ["Canales semicirculares", "Bogengänge (Gleichgewichtsorgan)", "Semicircular canals (balance organ)", "القنوات نصف الدائرية (عضو التوازن)", "Півколові канали (орган рівноваги)", "Полукружные каналы (орган равновесия)"],
  "x eustachian tube": ["Tuba auditiva", "Ohrtrompete (Belüftung des Mittelohrs)", "Eustachian tube (ventilates the middle ear)", "قناة استاكيوس (تهوية الأذن الوسطى)", "Слухова труба (вентиляція середнього вуха)", "Слуховая труба (вентиляция среднего уха)"],
  "x palatine tonsil": ["Tonsilla palatina", "Gaumenmandel", "Tonsil", "اللوزة الحنكية", "Піднебінний мигдалик", "Нёбная миндалина"],
  "x adenoid": ["Tonsilla pharyngea", "Rachenmandel („Polypen“)", "Adenoids", "اللحمية (الزوائد الأنفية)", "Аденоїди (глотковий мигдалик)", "Аденоиды (глоточная миндалина)"],
  "x maxillary sinus": ["Sinus maxillaris", "Kieferhöhle", "Maxillary sinus (cheek sinus)", "الجيب الفكي", "Верхньощелепна пазуха", "Верхнечелюстная пазуха"],
  "x frontal sinus": ["Sinus frontalis", "Stirnhöhle", "Frontal sinus (forehead sinus)", "الجيب الجبهي", "Лобова пазуха", "Лобная пазуха"],
  "x sphenoid sinus": ["Sinus sphenoidalis", "Keilbeinhöhle", "Sphenoid sinus", "الجيب الوتدي", "Клиноподібна пазуха", "Клиновидная пазуха"],
  "x nasal septum": ["Septum nasi", "Nasenscheidewand", "Nasal septum", "الحاجز الأنفي", "Носова перегородка", "Носовая перегородка"],
  "x vocal fold": ["Plica vocalis", "Stimmlippe", "Vocal fold", "الطية الصوتية", "Голосова складка", "Голосовая складка"],
  "x airway": ["Cavitas nasi, Pharynx, Trachea", "Atemweg (Nase, Rachen, Luftröhre)", "Airway (nose, throat, windpipe)", "مجرى الهواء (الأنف، البلعوم، القصبة الهوائية)", "Дихальні шляхи (ніс, глотка, трахея)", "Дыхательные пути (нос, глотка, трахея)"],
  "x oral cavity": ["Cavitas oris", "Mundhöhle", "Oral cavity", "تجويف الفم", "Ротова порожнина", "Полость рта"],
  "x uvula": ["Uvula palatina", "Zäpfchen", "Uvula", "اللهاة", "Язичок", "Язычок"],
  "x tympanic cavity": ["Cavitas tympani", "Paukenhöhle (Mittelohr)", "Middle ear space", "جوف الطبلة (الأذن الوسطى)", "Барабанна порожнина (середнє вухо)", "Барабанная полость (среднее ухо)"],
  "x auditory nerve": ["Nervus vestibulocochlearis", "Hör- und Gleichgewichtsnerv", "Hearing and balance nerve", "عصب السمع والتوازن", "Слуховий і вестибулярний нерв", "Слуховой и вестибулярный нерв"],
  "x palatal arch": ["Arcus palatoglossus", "Gaumenbogen", "Palatal arch", "القوس الحنكي", "Піднебінна дужка", "Нёбная дужка"],
  "x tube opening": ["Torus tubarius", "Öffnung der Ohrtrompete", "Opening of the Eustachian tube", "فتحة قناة استاكيوس", "Отвір слухової труби", "Отверстие слуховой трубы"],
  "x middle concha": ["Concha nasalis media", "Mittlere Nasenmuschel", "Middle turbinate", "المحارة الأنفية الوسطى", "Середня носова раковина", "Средняя носовая раковина"],
  "x sinus opening": ["Ostium sinus maxillaris", "Öffnung der Kieferhöhle", "Opening of the maxillary sinus", "فتحة الجيب الفكي", "Отвір верхньощелепної пазухи", "Отверстие верхнечелюстной пазухи"],
  "x ethmoid cells": ["Cellulae ethmoidales", "Siebbeinzellen", "Ethmoid air cells", "الخلايا الغربالية", "Решітчасті комірки", "Решётчатые ячейки"],
  "soft tissue": ["Textus mollis", "Weichteile", "Soft tissue", "الأنسجة الرخوة", "М'які тканини", "Мягкие ткани"],
  "brain": ["Cerebrum", "Großhirn", "Brain (cerebrum)", "المخ", "Великий мозок", "Большой мозг"],
  "cerebellum": ["Cerebellum", "Kleinhirn", "Cerebellum", "المخيخ", "Мозочок", "Мозжечок"],
  "brainstem": ["Truncus encephali", "Hirnstamm", "Brainstem", "جذع الدماغ", "Стовбур мозку", "Ствол мозга"],
};

const GROUP_LABEL = {
  skin: ["Haut", "Skin", "الجلد", "Шкіра", "Кожа"],
  bone: ["Knochen", "Bone", "عظم", "Кістка", "Кость"],
  muscle: ["Muskel", "Muscle", "عضلة", "М'яз", "Мышца"],
  brain: ["Gehirn", "Brain", "الدماغ", "Мозок", "Мозг"],
  ear: ["Ohr", "Ear", "الأذن", "Вухо", "Ухо"],
  nose: ["Nase", "Nose", "الأنف", "Ніс", "Нос"],
  throat: ["Mund und Rachen", "Mouth and throat", "الفم والبلعوم", "Рот і глотка", "Рот и глотка"],
  larynx: ["Kehlkopf", "Voice box", "الحنجرة", "Гортань", "Гортань"],
  eye: ["Auge", "Eye", "العين", "Око", "Глаз"],
};
const LANG_INDEX = { de: 0, en: 1, ar: 2, uk: 3, ru: 4 };
const SIDE = { L: ["links", "left", "يسار", "ліворуч", "слева", "sin."], R: ["rechts", "right", "يمين", "праворуч", "справа", "dext."] };

// Zähne: aus Bausteinen zusammengesetzt
const TOOTH = {
  "central secondary incisor": ["Dens incisivus medialis", "Mittlerer Schneidezahn", "Central incisor", "القاطعة المركزية", "Центральний різець", "Центральный резец"],
  "lateral secondary incisor": ["Dens incisivus lateralis", "Seitlicher Schneidezahn", "Lateral incisor", "القاطعة الجانبية", "Бічний різець", "Боковой резец"],
  "secondary canine": ["Dens caninus", "Eckzahn", "Canine tooth", "الناب", "Ікло", "Клык"],
  "first secondary premolar": ["Dens premolaris I", "Erster kleiner Backenzahn", "First premolar", "الضاحك الأول", "Перший малий кутній зуб", "Первый малый коренной зуб"],
  "second secondary premolar": ["Dens premolaris II", "Zweiter kleiner Backenzahn", "Second premolar", "الضاحك الثاني", "Другий малий кутній зуб", "Второй малый коренной зуб"],
  "first secondary molar": ["Dens molaris I", "Erster großer Backenzahn", "First molar", "الرحى الأولى", "Перший великий кутній зуб", "Первый большой коренной зуб"],
  "second secondary molar": ["Dens molaris II", "Zweiter großer Backenzahn", "Second molar", "الرحى الثانية", "Другий великий кутній зуб", "Второй большой коренной зуб"],
};
const JAW = { upper: ["sup.", "oben", "upper", "علوي", "верхній", "верхний"], lower: ["inf.", "unten", "lower", "سفلي", "нижній", "нижний"] };

export function baseKey(name) {
  return name.replace(/\b(left|right) /ig, "").replace(/^set of /i, "").toLowerCase();
}

// Liefert { title, sub } für die Anzeige. level: "patient" | "medical"
export function displayName(part, lang, level) {
  const li = LANG_INDEX[lang] ?? 0;
  const key = part.nameKey || baseKey(part.name);
  let row = NAMES[key];
  let jaw = "";
  const tooth = key.match(/^(upper|lower) (.+) tooth$/);
  if (tooth) { row = TOOTH[tooth[2]]; jaw = tooth[1]; }
  if (!row) return { title: part.name, sub: "" };
  const latin = row[0] + (jaw ? " " + JAW[jaw][0] : "") + (part.side ? ` (${SIDE[part.side][5]})` : "");
  const sideTxt = part.side ? SIDE[part.side][li] : "";
  const tail = [jaw && JAW[jaw][li + 1], sideTxt].filter(Boolean).join(", ");
  const plainBase = row[li + 1];
  const plain = plainBase ? plainBase + (tail ? ` (${tail})` : "") : null;
  if (level === "medical") return { title: latin, sub: plain || "" };
  if (plain) return { title: plain, sub: latin };
  return { title: latin, sub: GROUP_LABEL[part.group] ? GROUP_LABEL[part.group][li] + (tail ? ` · ${tail}` : "") : "" };
}

export function groupLabel(group, lang) { return (GROUP_LABEL[group] || [group])[LANG_INDEX[lang] ?? 0]; }

// Alle Suchbegriffe einer Struktur (für die lokale Freitext-Suche)
export function searchTerms(part) {
  const key = part.nameKey || baseKey(part.name);
  const tooth = key.match(/^(upper|lower) (.+) tooth$/);
  const row = tooth ? TOOTH[tooth[2]] : NAMES[key];
  const out = [key.replace(/^x /, "")];
  if (row) for (const s of row) if (s) out.push(s);
  return out;
}
