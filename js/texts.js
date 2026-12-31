import { MORE_TEXT } from "./texts-more.js";
// Texte der Eingriffe: je Schritt Patientensprache (p) und Fachsprache (m) in fünf Sprachen.
// Inhaltlich bewusst allgemein gehalten; ersetzt kein Aufklärungsgespräch.
export const PROC_TEXT = {
  grommet: {
    title: { de: "Paukenröhrchen", en: "Ear tube (grommet)", ar: "أنبوب تهوية الأذن", uk: "Вентиляційна трубка у вусі", ru: "Вентиляционная трубка в ухе" },
    medTitle: { de: "Parazentese mit Paukendrainage", en: "Myringotomy with tympanostomy tube", ar: "بضع الطبلة مع أنبوب تهوية", uk: "Парацентез із шунтуванням барабанної порожнини", ru: "Парацентез с шунтированием барабанной полости" },
    steps: [
      { p: {
          de: "So funktioniert das Ohr: Schall wandert durch den Gehörgang zum Trommelfell. Dahinter liegt das Mittelohr mit drei winzigen Knöchelchen. Es ist mit Luft gefüllt und wird über die Ohrtrompete vom Rachen aus belüftet.",
          en: "This is how the ear works: sound travels through the ear canal to the eardrum. Behind it lies the middle ear with three tiny bones. It is filled with air and is ventilated from the throat through the Eustachian tube.",
          ar: "هكذا تعمل الأذن: ينتقل الصوت عبر قناة الأذن إلى طبلة الأذن. خلفها تقع الأذن الوسطى وفيها ثلاث عظيمات صغيرة. وهي مملوءة بالهواء وتتم تهويتها من البلعوم عبر قناة استاكيوس.",
          uk: "Так працює вухо: звук проходить слуховим проходом до барабанної перетинки. За нею розташоване середнє вухо з трьома крихітними кісточками. Воно заповнене повітрям і вентилюється з глотки через слухову трубу.",
          ru: "Так работает ухо: звук проходит по слуховому проходу к барабанной перепонке. За ней находится среднее ухо с тремя крошечными косточками. Оно заполнено воздухом и вентилируется из глотки через слуховую трубу." },
        m: {
          de: "Normalbefund: Schallleitung über Meatus acusticus externus, Membrana tympanica und Ossikelkette (Malleus, Incus, Stapes) zur Cochlea. Belüftung und Druckausgleich der Paukenhöhle über die Tuba auditiva.",
          en: "Normal findings: sound conduction via the external auditory canal, tympanic membrane and ossicular chain (malleus, incus, stapes) to the cochlea. Ventilation and pressure equalisation of the tympanic cavity via the Eustachian tube.",
          ar: "الحالة الطبيعية: توصيل الصوت عبر مجرى السمع الخارجي والغشاء الطبلي وسلسلة العظيمات (المطرقة، السندان، الركاب) إلى القوقعة. تهوية التجويف الطبلي ومعادلة الضغط عبر النفير السمعي.",
          uk: "Норма: звукопроведення через зовнішній слуховий прохід, барабанну перетинку та ланцюг слухових кісточок (молоточок, коваделко, стремінце) до завитки. Вентиляція й вирівнювання тиску барабанної порожнини через слухову трубу.",
          ru: "Норма: звукопроведение через наружный слуховой проход, барабанную перепонку и цепь слуховых косточек (молоточек, наковальня, стремечко) к улитке. Вентиляция и выравнивание давления в барабанной полости через слуховую трубу." } },
      { p: {
          de: "Das Problem: Die Ohrtrompete belüftet nicht mehr richtig. Hinter dem Trommelfell sammelt sich Flüssigkeit. Das Trommelfell kann nicht mehr frei schwingen, man hört wie durch Watte.",
          en: "The problem: the Eustachian tube no longer ventilates properly. Fluid collects behind the eardrum. The eardrum can no longer move freely, so hearing is muffled.",
          ar: "المشكلة: قناة استاكيوس لم تعد تهوّي الأذن جيداً. يتجمع سائل خلف طبلة الأذن، فلا تستطيع الطبلة الاهتزاز بحرية ويصبح السمع مكتوماً.",
          uk: "Проблема: слухова труба більше не вентилює вухо як слід. За барабанною перетинкою збирається рідина. Перетинка не може вільно коливатися, і слух стає приглушеним.",
          ru: "Проблема: слуховая труба больше не вентилирует ухо как следует. За барабанной перепонкой скапливается жидкость. Перепонка не может свободно колебаться, и слух становится приглушённым." },
        m: {
          de: "Pathologie: Tubenventilationsstörung mit Seromukotympanon (Paukenerguss). Eingeschränkte Trommelfellbeweglichkeit, Schallleitungsschwerhörigkeit, flaches Tympanogramm (Typ B).",
          en: "Pathology: Eustachian tube dysfunction with otitis media with effusion. Reduced tympanic membrane mobility, conductive hearing loss, flat tympanogram (type B).",
          ar: "المرضيات: خلل في وظيفة النفير السمعي مع التهاب الأذن الوسطى الانصبابي. نقص حركة الغشاء الطبلي، نقص سمع توصيلي، مخطط طبلي مسطح (النمط B).",
          uk: "Патологія: дисфункція слухової труби з ексудативним середнім отитом. Обмежена рухливість барабанної перетинки, кондуктивна приглухуватість, плоска тимпанограма (тип B).",
          ru: "Патология: дисфункция слуховой трубы с экссудативным средним отитом. Ограничение подвижности барабанной перепонки, кондуктивная тугоухость, плоская тимпанограмма (тип B)." } },
      { p: {
          de: "Der Eingriff: Unter dem Mikroskop wird das Trommelfell mit einem winzigen Schnitt geöffnet. Die Flüssigkeit wird abgesaugt. Dann wird ein kleines Röhrchen in den Schnitt gesetzt. Das dauert nur wenige Minuten.",
          en: "The procedure: under a microscope, a tiny cut is made in the eardrum. The fluid is suctioned out. Then a small tube is placed in the cut. This takes only a few minutes.",
          ar: "الإجراء: تحت المجهر يُفتح شق صغير جداً في طبلة الأذن ويُشفط السائل، ثم يوضع أنبوب صغير في الشق. يستغرق ذلك دقائق قليلة فقط.",
          uk: "Втручання: під мікроскопом у барабанній перетинці роблять крихітний розріз. Рідину відсмоктують. Потім у розріз встановлюють маленьку трубочку. Це триває лише кілька хвилин.",
          ru: "Вмешательство: под микроскопом в барабанной перепонке делают крошечный разрез. Жидкость отсасывают. Затем в разрез устанавливают маленькую трубочку. Это занимает всего несколько минут." },
        m: {
          de: "Eingriff: Parazentese im vorderen unteren Quadranten unter mikroskopischer Sicht, Absaugen des Ergusses, Einlage eines Paukenröhrchens in die Inzision.",
          en: "Procedure: myringotomy in the anterior inferior quadrant under the microscope, aspiration of the effusion, insertion of a tympanostomy tube into the incision.",
          ar: "الإجراء: بضع الطبلة في الربع الأمامي السفلي تحت المجهر، شفط الانصباب، ثم وضع أنبوب تهوية في الشق.",
          uk: "Втручання: парацентез у передньонижньому квадранті під мікроскопом, аспірація ексудату, встановлення тимпаностомічної трубки в розріз.",
          ru: "Вмешательство: парацентез в передненижнем квадранте под микроскопом, аспирация экссудата, установка тимпаностомической трубки в разрез." } },
      { p: {
          de: "Danach: Durch das Röhrchen kommt wieder Luft ins Mittelohr. Das Trommelfell schwingt frei und das Hören wird besser.",
          en: "Afterwards: air reaches the middle ear again through the tube. The eardrum moves freely and hearing improves.",
          ar: "بعد ذلك: يدخل الهواء من جديد إلى الأذن الوسطى عبر الأنبوب. تهتز الطبلة بحرية ويتحسن السمع.",
          uk: "Після цього: через трубочку повітря знову потрапляє в середнє вухо. Перетинка вільно коливається, слух покращується.",
          ru: "После этого: через трубочку воздух снова поступает в среднее ухо. Перепонка свободно колеблется, слух улучшается." },
        m: {
          de: "Ergebnis: Belüftung der Pauke über das Röhrchen, Normalisierung der Schallleitung.",
          en: "Result: ventilation of the tympanic cavity through the tube, normalised sound conduction.",
          ar: "النتيجة: تهوية التجويف الطبلي عبر الأنبوب وعودة التوصيل الصوتي إلى طبيعته.",
          uk: "Результат: вентиляція барабанної порожнини через трубку, нормалізація звукопроведення.",
          ru: "Результат: вентиляция барабанной полости через трубку, нормализация звукопроведения." } },
      { p: {
          de: "Nach einigen Monaten: Das Trommelfell schiebt das Röhrchen meist von selbst heraus. Es liegt dann im Gehörgang und wird bei einer Kontrolle entfernt. Die kleine Öffnung im Trommelfell schließt sich.",
          en: "After some months: the eardrum usually pushes the tube out on its own. It then lies in the ear canal and is removed at a check-up. The small opening in the eardrum closes.",
          ar: "بعد عدة أشهر: تدفع الطبلة الأنبوب إلى الخارج من تلقاء نفسها في الغالب. يبقى عندها في قناة الأذن ويُزال عند المراجعة. وتلتئم الفتحة الصغيرة في الطبلة.",
          uk: "Через кілька місяців: перетинка зазвичай сама виштовхує трубочку. Вона лежить у слуховому проході, і її видаляють під час огляду. Маленький отвір у перетинці закривається.",
          ru: "Через несколько месяцев: перепонка обычно сама выталкивает трубочку. Она лежит в слуховом проходе, и её удаляют на осмотре. Маленькое отверстие в перепонке закрывается." },
        m: {
          de: "Verlauf: Spontane Extrusion meist nach 6 bis 12 Monaten, Kontrollen bis zum Verschluss des Trommelfells.",
          en: "Course: spontaneous extrusion usually after 6 to 12 months; follow-up until the tympanic membrane has closed.",
          ar: "المسار: يخرج الأنبوب تلقائياً غالباً بعد 6 إلى 12 شهراً، مع متابعة حتى انغلاق الغشاء الطبلي.",
          uk: "Перебіг: спонтанна екструзія зазвичай через 6–12 місяців, контроль до закриття перетинки.",
          ru: "Течение: спонтанная экструзия обычно через 6–12 месяцев, наблюдение до закрытия перепонки." } },
    ],
  },
  tonsillectomy: {
    title: { de: "Mandelentfernung", en: "Tonsil removal", ar: "استئصال اللوزتين", uk: "Видалення мигдаликів", ru: "Удаление миндалин" },
    medTitle: { de: "Tonsillektomie", en: "Tonsillectomy", ar: "استئصال اللوزتين", uk: "Тонзилектомія", ru: "Тонзиллэктомия" },
    steps: [
      { p: {
          de: "Die Gaumenmandeln sitzen hinten im Rachen, links und rechts neben dem Zäpfchen. Sie gehören zur Abwehr und fangen Keime ab, die über Mund und Nase kommen.",
          en: "The tonsils sit at the back of the throat, left and right of the uvula. They are part of the immune system and catch germs that enter through the mouth and nose.",
          ar: "تقع اللوزتان في مؤخرة الحلق على يمين ويسار اللهاة. وهما جزء من جهاز المناعة وتلتقطان الجراثيم الداخلة عبر الفم والأنف.",
          uk: "Піднебінні мигдалики розташовані в глибині горла, ліворуч і праворуч від язичка. Вони є частиною імунної системи й затримують мікроби, що потрапляють через рот і ніс.",
          ru: "Нёбные миндалины расположены в глубине горла, слева и справа от язычка. Они относятся к иммунной системе и задерживают микробы, попадающие через рот и нос." },
        m: {
          de: "Normalbefund: Tonsillae palatinae in der Fossa tonsillaris zwischen vorderem und hinterem Gaumenbogen, Teil des Waldeyer-Rachenrings.",
          en: "Normal findings: palatine tonsils in the tonsillar fossa between the anterior and posterior palatal arches, part of Waldeyer's ring.",
          ar: "الحالة الطبيعية: اللوزتان الحنكيتان في الحفرة اللوزية بين القوسين الحنكيين الأمامي والخلفي، وهما جزء من حلقة فالداير.",
          uk: "Норма: піднебінні мигдалики в мигдаликовій ямці між передньою та задньою піднебінними дужками, частина кільця Вальдеєра.",
          ru: "Норма: нёбные миндалины в миндаликовой ямке между передней и задней нёбными дужками, часть кольца Вальдейера." } },
      { p: {
          de: "Das Problem: Die Mandeln entzünden sich immer wieder oder sind dauerhaft stark vergrößert. Das führt zu Halsschmerzen und Fieber, manchmal auch zu Schluckbeschwerden oder Atemaussetzern im Schlaf.",
          en: "The problem: the tonsils become inflamed again and again or are permanently very enlarged. This causes sore throat and fever, sometimes also trouble swallowing or pauses in breathing during sleep.",
          ar: "المشكلة: تلتهب اللوزتان مراراً أو تبقيان متضخمتين بشدة. يسبب ذلك ألماً في الحلق وحمى، وأحياناً صعوبة في البلع أو انقطاع التنفس أثناء النوم.",
          uk: "Проблема: мигдалики запалюються знову і знову або постійно сильно збільшені. Це спричиняє біль у горлі та гарячку, іноді також утруднене ковтання чи зупинки дихання уві сні.",
          ru: "Проблема: миндалины воспаляются снова и снова или постоянно сильно увеличены. Это вызывает боль в горле и лихорадку, иногда также затруднение глотания или остановки дыхания во сне." },
        m: {
          de: "Pathologie: rezidivierende akute Tonsillitis bzw. Tonsillenhyperplasie mit Obstruktion (kissing tonsils), ggf. obstruktives Schlafapnoe-Syndrom.",
          en: "Pathology: recurrent acute tonsillitis or tonsillar hypertrophy with obstruction (kissing tonsils), possibly obstructive sleep apnoea.",
          ar: "المرضيات: التهاب لوزتين حاد متكرر أو ضخامة لوزتين مع انسداد (لوزتان متلامستان)، وربما متلازمة انقطاع النفس الانسدادي أثناء النوم.",
          uk: "Патологія: рецидивний гострий тонзиліт або гіперплазія мигдаликів з обструкцією (kissing tonsils), можливе обструктивне апное сну.",
          ru: "Патология: рецидивирующий острый тонзиллит или гиперплазия миндалин с обструкцией (kissing tonsils), возможно обструктивное апноэ сна." } },
      { p: {
          de: "Der Eingriff: In Vollnarkose werden beide Mandeln durch den offenen Mund vorsichtig aus ihrem Bett gelöst und entfernt. Von außen ist kein Schnitt nötig. Kleine Blutungen werden sofort gestillt.",
          en: "The procedure: under general anaesthesia, both tonsils are carefully separated from their bed and removed through the open mouth. No cut on the outside is needed. Small bleeds are stopped straight away.",
          ar: "الإجراء: تحت التخدير العام تُفصل اللوزتان بعناية عن موضعهما وتُستأصلان عبر الفم المفتوح. لا حاجة لأي شق خارجي، ويُوقف أي نزف صغير فوراً.",
          uk: "Втручання: під загальним наркозом обидва мигдалики обережно відокремлюють від ложа й видаляють через відкритий рот. Зовнішній розріз не потрібен. Дрібні кровотечі одразу зупиняють.",
          ru: "Вмешательство: под общим наркозом обе миндалины осторожно отделяют от ложа и удаляют через открытый рот. Наружный разрез не нужен. Небольшие кровотечения сразу останавливают." },
        m: {
          de: "Eingriff: extrakapsuläre Tonsillektomie in Intubationsnarkose, transorale Präparation entlang der Tonsillenkapsel, Blutstillung durch bipolare Koagulation oder Ligatur.",
          en: "Procedure: extracapsular tonsillectomy under general anaesthesia with intubation, transoral dissection along the tonsillar capsule, haemostasis by bipolar coagulation or ligature.",
          ar: "الإجراء: استئصال اللوزتين خارج المحفظة تحت التخدير العام مع التنبيب، تسليخ عبر الفم على طول محفظة اللوزة، وإرقاء بالتخثير ثنائي القطب أو بالربط.",
          uk: "Втручання: екстракапсулярна тонзилектомія під інтубаційним наркозом, трансоральне препарування вздовж капсули мигдалика, гемостаз біполярною коагуляцією або лігатурою.",
          ru: "Вмешательство: экстракапсулярная тонзиллэктомия под интубационным наркозом, трансоральная препаровка вдоль капсулы миндалины, гемостаз биполярной коагуляцией или лигатурой." } },
      { p: {
          de: "Danach: Auf den Wunden bildet sich ein weißlicher Belag, das ist normal. In etwa zwei bis drei Wochen heilt alles ab. Schmerzen beim Schlucken sind in den ersten Tagen üblich. Bei einer Blutung aus dem Mund bitte sofort in die Klinik kommen.",
          en: "Afterwards: a whitish coating forms on the wounds, which is normal. Everything heals in about two to three weeks. Pain when swallowing is common in the first days. If there is bleeding from the mouth, please come to the hospital immediately.",
          ar: "بعد ذلك: تتكون طبقة بيضاء على الجرحين وهذا طبيعي. يلتئم كل شيء خلال أسبوعين إلى ثلاثة أسابيع تقريباً. ألم البلع شائع في الأيام الأولى. عند حدوث نزف من الفم يجب الحضور إلى المستشفى فوراً.",
          uk: "Після цього: на ранах утворюється білуватий наліт, це нормально. Усе загоюється приблизно за два-три тижні. Біль під час ковтання в перші дні є звичним. У разі кровотечі з рота негайно зверніться до лікарні.",
          ru: "После этого: на ранах образуется беловатый налёт, это нормально. Всё заживает примерно за две-три недели. Боль при глотании в первые дни обычна. При кровотечении изо рта немедленно обратитесь в больницу." },
        m: {
          de: "Verlauf: Fibrinbeläge in den Tonsillenlogen, sekundäre Wundheilung über 2 bis 3 Wochen. Nachblutungsrisiko mit Gipfeln am OP-Tag und um den 5. bis 8. Tag (Abstoßung der Fibrinbeläge); stationäre Überwachung, Analgesie.",
          en: "Course: fibrin coating in the tonsillar fossae, healing by secondary intention over 2 to 3 weeks. Risk of post-operative bleeding with peaks on the day of surgery and around days 5 to 8 (fibrin slough separation); inpatient monitoring, analgesia.",
          ar: "السير: أغشية فيبرينية في الحفرتين اللوزيتين والتئام ثانوي خلال 2 إلى 3 أسابيع. خطر النزف بعد الجراحة يبلغ ذروته يوم العملية ونحو اليوم 5 إلى 8 (انفصال الأغشية الفيبرينية)؛ مراقبة في المستشفى وتسكين الألم.",
          uk: "Перебіг: фібринові нальоти в мигдаликових нішах, загоєння вторинним натягом протягом 2–3 тижнів. Ризик післяопераційної кровотечі з піками в день операції та на 5–8-й день (відторгнення фібрину); стаціонарне спостереження, аналгезія.",
          ru: "Течение: фибриновые налёты в миндаликовых нишах, заживление вторичным натяжением в течение 2–3 недель. Риск послеоперационного кровотечения с пиками в день операции и на 5–8-й день (отторжение фибрина); стационарное наблюдение, анальгезия." } },
    ],
  },
  septoplasty: {
    title: { de: "Begradigung der Nasenscheidewand", en: "Straightening the nasal septum", ar: "تقويم الحاجز الأنفي", uk: "Вирівнювання носової перегородки", ru: "Выпрямление носовой перегородки" },
    medTitle: { de: "Septumplastik", en: "Septoplasty", ar: "رأب الحاجز الأنفي", uk: "Септопластика", ru: "Септопластика" },
    steps: [
      { p: {
          de: "Die Nasenscheidewand teilt die Nase in eine linke und eine rechte Seite. Sie besteht vorn aus Knorpel und hinten aus Knochen. Ist sie gerade, strömt die Luft auf beiden Seiten frei.",
          en: "The nasal septum divides the nose into a left and a right side. It is made of cartilage at the front and bone at the back. When it is straight, air flows freely on both sides.",
          ar: "الحاجز الأنفي يقسم الأنف إلى جهة يمنى وجهة يسرى. يتكون من غضروف في الأمام وعظم في الخلف. عندما يكون مستقيماً يمر الهواء بحرية من الجهتين.",
          uk: "Носова перегородка ділить ніс на ліву і праву половини. Спереду вона складається з хряща, ззаду з кістки. Коли вона рівна, повітря вільно проходить з обох боків.",
          ru: "Носовая перегородка делит нос на левую и правую половины. Спереди она состоит из хряща, сзади из кости. Когда она ровная, воздух свободно проходит с обеих сторон." },
        m: {
          de: "Normalbefund: Septum nasi aus Cartilago septi nasi, Lamina perpendicularis des Os ethmoidale und Vomer; seitengleiche nasale Luftpassage.",
          en: "Normal findings: nasal septum formed by the septal cartilage, the perpendicular plate of the ethmoid and the vomer; symmetrical nasal airflow.",
          ar: "الحالة الطبيعية: الحاجز الأنفي مكوّن من غضروف الحاجز والصفيحة العمودية للعظم الغربالي وعظم الميكعة؛ جريان هواء أنفي متناظر.",
          uk: "Норма: перегородка носа утворена хрящем перегородки, перпендикулярною пластинкою решітчастої кістки та лемешем; симетричне носове дихання.",
          ru: "Норма: перегородка носа образована хрящом перегородки, перпендикулярной пластинкой решётчатой кости и сошником; симметричное носовое дыхание." } },
      { p: {
          de: "Das Problem: Die Scheidewand ist verbogen und engt eine Nasenseite ein. Durch diese Seite bekommt man schlecht Luft. Das kann auch zu Schnarchen und häufigen Entzündungen der Nebenhöhlen führen.",
          en: "The problem: the septum is bent and narrows one side of the nose. It is hard to breathe through that side. This can also lead to snoring and frequent sinus infections.",
          ar: "المشكلة: الحاجز منحرف ويضيّق إحدى جهتي الأنف، فيصعب التنفس من تلك الجهة. قد يؤدي ذلك أيضاً إلى الشخير والتهابات متكررة في الجيوب الأنفية.",
          uk: "Проблема: перегородка викривлена й звужує одну половину носа. Через неї важко дихати. Це також може спричиняти хропіння та часті запалення пазух.",
          ru: "Проблема: перегородка искривлена и сужает одну половину носа. Через неё трудно дышать. Это также может приводить к храпу и частым воспалениям пазух." },
        m: {
          de: "Pathologie: Septumdeviation mit einseitiger nasaler Obstruktion, häufig kombiniert mit kompensatorischer Muschelhyperplasie der Gegenseite.",
          en: "Pathology: septal deviation with unilateral nasal obstruction, often combined with compensatory turbinate hypertrophy on the opposite side.",
          ar: "المرضيات: انحراف الحاجز الأنفي مع انسداد أنفي أحادي الجانب، ويترافق كثيراً مع ضخامة معاوضة في القرينات في الجهة المقابلة.",
          uk: "Патологія: девіація перегородки з однобічною назальною обструкцією, часто в поєднанні з компенсаторною гіпертрофією носових раковин протилежного боку.",
          ru: "Патология: девиация перегородки с односторонней назальной обструкцией, часто в сочетании с компенсаторной гипертрофией носовых раковин противоположной стороны." } },
      { p: {
          de: "Der Eingriff: Durch ein Nasenloch wird die Schleimhaut von der Scheidewand abgehoben. Die verbogenen Teile von Knorpel und Knochen werden begradigt oder entfernt. Von außen sieht man keinen Schnitt.",
          en: "The procedure: through one nostril, the lining is lifted off the septum. The bent parts of cartilage and bone are straightened or removed. No cut is visible from the outside.",
          ar: "الإجراء: عبر إحدى فتحتي الأنف يُرفع الغشاء المخاطي عن الحاجز، ثم تُقوَّم الأجزاء المنحرفة من الغضروف والعظم أو تُزال. لا يظهر أي شق من الخارج.",
          uk: "Втручання: через одну ніздрю слизову оболонку відшаровують від перегородки. Викривлені частини хряща й кістки вирівнюють або видаляють. Зовні розрізу не видно.",
          ru: "Вмешательство: через одну ноздрю слизистую оболочку отслаивают от перегородки. Искривлённые части хряща и кости выпрямляют или удаляют. Снаружи разреза не видно." },
        m: {
          de: "Eingriff: Hemitransfixionsschnitt, subperichondrale und subperiostale Tunnelierung, Resektion bzw. Reposition der deviierten Anteile, Schienung mit Septumfolien.",
          en: "Procedure: hemitransfixion incision, subperichondrial and subperiosteal tunnelling, resection or repositioning of the deviated parts, splinting with septal splints.",
          ar: "الإجراء: شق نصف ناقل، تسليخ تحت سمحاق الغضروف وتحت السمحاق، استئصال أو إعادة وضع الأجزاء المنحرفة، ثم تثبيت بجبائر الحاجز.",
          uk: "Втручання: гемітрансфіксійний розріз, субперихондральне та субперіостальне тунелювання, резекція або репозиція девійованих ділянок, шинування септальними сплінтами.",
          ru: "Вмешательство: гемитрансфикционный разрез, субперихондральное и субпериостальное туннелирование, резекция или репозиция девиированных участков, шинирование септальными сплинтами." } },
      { p: {
          de: "Danach: Die Scheidewand steht gerade und die Luft strömt wieder auf beiden Seiten. Dünne Schienen stützen sie in den ersten Tagen. Die Nase ist anfangs geschwollen und sollte gut gepflegt werden.",
          en: "Afterwards: the septum is straight and air flows on both sides again. Thin splints support it for the first days. The nose is swollen at first and needs good care.",
          ar: "بعد ذلك: يصبح الحاجز مستقيماً ويمر الهواء من الجهتين من جديد. تدعمه جبائر رقيقة في الأيام الأولى. يكون الأنف متورماً في البداية ويحتاج إلى عناية جيدة.",
          uk: "Після цього: перегородка рівна, повітря знову проходить з обох боків. Тонкі шини підтримують її в перші дні. Спочатку ніс набряклий і потребує ретельного догляду.",
          ru: "После этого: перегородка ровная, воздух снова проходит с обеих сторон. Тонкие шины поддерживают её в первые дни. Сначала нос отёчен и требует тщательного ухода." },
        m: {
          de: "Ergebnis: mittelständiges Septum, seitengleiche Nasenatmung. Entfernung der Septumfolien nach einigen Tagen, Nasenpflege mit Salben und Spülungen.",
          en: "Result: midline septum, symmetrical nasal breathing. Removal of the septal splints after a few days; nasal care with ointments and rinses.",
          ar: "النتيجة: حاجز في الخط المتوسط وتنفس أنفي متناظر. تُزال جبائر الحاجز بعد بضعة أيام، مع عناية أنفية بالمراهم والغسولات.",
          uk: "Результат: перегородка по середній лінії, симетричне носове дихання. Видалення сплінтів через кілька днів, догляд за носом із мазями та промиваннями.",
          ru: "Результат: перегородка по средней линии, симметричное носовое дыхание. Удаление сплинтов через несколько дней, уход за носом с мазями и промываниями." } },
    ],
  },
  fess: {
    title: { de: "Nasennebenhöhlen-OP", en: "Sinus surgery", ar: "جراحة الجيوب الأنفية", uk: "Операція на приносових пазухах", ru: "Операция на околоносовых пазухах" },
    medTitle: { de: "Funktionelle endoskopische NNH-Chirurgie (FESS)", en: "Functional endoscopic sinus surgery (FESS)", ar: "جراحة الجيوب الوظيفية بالمنظار (FESS)", uk: "Функціональна ендоскопічна хірургія пазух (FESS)", ru: "Функциональная эндоскопическая хирургия пазух (FESS)" },
    steps: [
      { p: {
          de: "Die Nasennebenhöhlen sind luftgefüllte Räume im Gesichtsschädel: Stirnhöhlen, Kieferhöhlen und weitere tief hinter der Nase. Über kleine Öffnungen sind sie mit der Nase verbunden. Dort fließt Schleim ab und Luft kommt hinein.",
          en: "The sinuses are air-filled spaces in the bones of the face: the forehead sinuses, the cheek sinuses and others deep behind the nose. They connect to the nose through small openings. Mucus drains out there and air gets in.",
          ar: "الجيوب الأنفية فراغات مملوءة بالهواء في عظام الوجه: الجيبان الجبهيان والجيبان الفكيان وجيوب أخرى عميقة خلف الأنف. تتصل بالأنف عبر فتحات صغيرة يخرج منها المخاط ويدخل الهواء.",
          uk: "Приносові пазухи це заповнені повітрям порожнини в кістках обличчя: лобові, верхньощелепні та інші, глибоко за носом. Вони з'єднані з носом маленькими отворами. Через них відтікає слиз і надходить повітря.",
          ru: "Околоносовые пазухи это заполненные воздухом полости в костях лица: лобные, верхнечелюстные и другие, глубоко за носом. Они соединены с носом маленькими отверстиями. Через них оттекает слизь и поступает воздух." },
        m: {
          de: "Normalbefund: pneumatisierte Sinus frontales, maxillares und sphenoidales (Siebbeinzellen nicht dargestellt). Drainage und Ventilation über die ostiomeatale Einheit im mittleren Nasengang.",
          en: "Normal findings: pneumatised frontal, maxillary and sphenoid sinuses (ethmoid cells not shown). Drainage and ventilation via the ostiomeatal complex in the middle meatus.",
          ar: "الحالة الطبيعية: جيوب جبهية وفكية ووتدية مهوّاة (الخلايا الغربالية غير معروضة). التصريف والتهوية عبر المركّب الفوهي الصماخي في الصماخ الأوسط.",
          uk: "Норма: пневматизовані лобові, верхньощелепні та клиноподібні пазухи (решітчасті комірки не показано). Дренаж і вентиляція через остіомеатальний комплекс у середньому носовому ході.",
          ru: "Норма: пневматизированные лобные, верхнечелюстные и клиновидные пазухи (решётчатые ячейки не показаны). Дренаж и вентиляция через остиомеатальный комплекс в среднем носовом ходе." } },
      { p: {
          de: "Das Problem: Die Schleimhaut ist dauerhaft geschwollen und verschließt die kleine Öffnung. Der Schleim staut sich in der Höhle. Das drückt im Gesicht, die Nase ist verstopft und der Geruchssinn kann nachlassen.",
          en: "The problem: the lining is permanently swollen and blocks the small opening. Mucus builds up in the sinus. This causes pressure in the face, a blocked nose and sometimes a weaker sense of smell.",
          ar: "المشكلة: الغشاء المخاطي متورم بشكل دائم ويسد الفتحة الصغيرة، فيتجمع المخاط داخل الجيب. يسبب ذلك ضغطاً في الوجه وانسداداً في الأنف وقد تضعف حاسة الشم.",
          uk: "Проблема: слизова оболонка постійно набрякла й закриває маленький отвір. Слиз накопичується в пазусі. Це спричиняє тиск в обличчі, закладеність носа, а нюх може слабшати.",
          ru: "Проблема: слизистая оболочка постоянно отёчна и закрывает маленькое отверстие. Слизь накапливается в пазухе. Это вызывает давление в лице, заложенность носа, а обоняние может ослабевать." },
        m: {
          de: "Pathologie: chronische Rhinosinusitis mit Verlegung der ostiomeatalen Einheit, Sekretretention und Schleimhauthyperplasie im Sinus maxillaris.",
          en: "Pathology: chronic rhinosinusitis with obstruction of the ostiomeatal complex, retained secretions and mucosal hyperplasia in the maxillary sinus.",
          ar: "المرضيات: التهاب أنف وجيوب مزمن مع انسداد المركّب الفوهي الصماخي واحتباس المفرزات وفرط تنسج المخاطية في الجيب الفكي.",
          uk: "Патологія: хронічний риносинусит з блокадою остіомеатального комплексу, затримкою секрету та гіперплазією слизової у верхньощелепній пазусі.",
          ru: "Патология: хронический риносинусит с блокадой остиомеатального комплекса, задержкой секрета и гиперплазией слизистой в верхнечелюстной пазухе." } },
      { p: {
          de: "Der Eingriff: Durch das Nasenloch wird eine dünne Kamera eingeführt. Mit feinen Instrumenten wird die verengte Öffnung erweitert. Der gestaute Schleim kann abfließen. Die gesunde Schleimhaut bleibt erhalten.",
          en: "The procedure: a thin camera is passed in through the nostril. Fine instruments widen the narrowed opening. The trapped mucus can drain. The healthy lining is preserved.",
          ar: "الإجراء: تُدخل كاميرا رفيعة عبر فتحة الأنف، وتُوسَّع الفتحة المتضيقة بأدوات دقيقة، فيخرج المخاط المحتبس. ويُحافَظ على الغشاء المخاطي السليم.",
          uk: "Втручання: через ніздрю вводять тонку камеру. Тонкими інструментами розширюють звужений отвір. Накопичений слиз може відтекти. Здорову слизову зберігають.",
          ru: "Вмешательство: через ноздрю вводят тонкую камеру. Тонкими инструментами расширяют суженное отверстие. Скопившаяся слизь может оттечь. Здоровую слизистую сохраняют." },
        m: {
          de: "Eingriff: endonasale endoskopische Infundibulotomie mit Uncinektomie und Kieferhöhlenfensterung im mittleren Nasengang, schleimhautschonende Technik.",
          en: "Procedure: endonasal endoscopic infundibulotomy with uncinectomy and middle meatal antrostomy, mucosa-sparing technique.",
          ar: "الإجراء: بضع القمع بالتنظير عبر الأنف مع استئصال الناتئ الشصي وفتح الجيب الفكي في الصماخ الأوسط، بتقنية تحافظ على المخاطية.",
          uk: "Втручання: ендоназальна ендоскопічна інфундибулотомія з унцинектомією та антростомією в середньому носовому ході, слизовощадна техніка.",
          ru: "Вмешательство: эндоназальная эндоскопическая инфундибулотомия с унцинэктомией и антростомией в среднем носовом ходе, щадящая слизистую техника." } },
      { p: {
          de: "Danach: Die Höhle wird wieder belüftet und der Schleim fließt ab. Die Schleimhaut erholt sich in den folgenden Wochen. Nasenspülungen mit Salzwasser und die verordneten Sprays helfen bei der Heilung.",
          en: "Afterwards: the sinus is ventilated again and mucus drains. The lining recovers over the following weeks. Salt-water rinses and the prescribed sprays help healing.",
          ar: "بعد ذلك: تعود تهوية الجيب ويتصرف المخاط. يتعافى الغشاء المخاطي خلال الأسابيع التالية. غسل الأنف بالماء المالح والبخاخات الموصوفة يساعدان على الشفاء.",
          uk: "Після цього: пазуха знову вентилюється, слиз відтікає. Слизова відновлюється протягом наступних тижнів. Промивання носа сольовим розчином і призначені спреї допомагають загоєнню.",
          ru: "После этого: пазуха снова вентилируется, слизь оттекает. Слизистая восстанавливается в течение следующих недель. Промывания носа солевым раствором и назначенные спреи помогают заживлению." },
        m: {
          de: "Ergebnis: wiederhergestellte Ventilation und mukoziliäre Drainage. Nachsorge mit Nasenspülungen, topischen Steroiden und endoskopischen Kontrollen.",
          en: "Result: restored ventilation and mucociliary drainage. Aftercare with nasal irrigation, topical steroids and endoscopic follow-up.",
          ar: "النتيجة: استعادة التهوية والتصريف المخاطي الهدبي. رعاية لاحقة بغسولات أنفية وستيروئيدات موضعية ومتابعة تنظيرية.",
          uk: "Результат: відновлені вентиляція та мукоциліарний дренаж. Подальший догляд: промивання носа, топічні стероїди, ендоскопічний контроль.",
          ru: "Результат: восстановленные вентиляция и мукоцилиарный дренаж. Последующий уход: промывания носа, топические стероиды, эндоскопический контроль." } },
    ],
  },
  vocal: {
    title: { de: "Stimmlippen-OP", en: "Vocal fold surgery", ar: "جراحة الطيتين الصوتيتين", uk: "Операція на голосових складках", ru: "Операция на голосовых складках" },
    medTitle: { de: "Mikrolaryngoskopie mit Polypabtragung", en: "Microlaryngoscopy with polyp removal", ar: "تنظير الحنجرة المجهري مع استئصال سليلة", uk: "Мікроларингоскопія з видаленням поліпа", ru: "Микроларингоскопия с удалением полипа" },
    steps: [
      { p: {
          de: "Blick von oben in den Kehlkopf: Die beiden Stimmlippen öffnen sich beim Atmen und schließen sich beim Sprechen. Die Atemluft bringt sie zum Schwingen, so entsteht die Stimme.",
          en: "Looking down into the voice box: the two vocal folds open for breathing and close for speaking. The air from the lungs makes them vibrate, and this creates the voice.",
          ar: "نظرة من الأعلى إلى الحنجرة: تنفتح الطيتان الصوتيتان عند التنفس وتنغلقان عند الكلام. هواء الزفير يجعلهما تهتزان، وهكذا ينشأ الصوت.",
          uk: "Погляд згори в гортань: дві голосові складки розкриваються під час дихання і змикаються під час мовлення. Повітря змушує їх коливатися, і так виникає голос.",
          ru: "Вид сверху в гортань: две голосовые складки раскрываются при дыхании и смыкаются при речи. Воздух заставляет их колебаться, и так возникает голос." },
        m: {
          de: "Normalbefund: laryngoskopischer Blick auf die Glottis. Respiration in Abduktion, Phonation mit vollständigem Glottisschluss und regelmäßiger Schleimhautwelle.",
          en: "Normal findings: laryngoscopic view of the glottis. Abduction during respiration; phonation with complete glottic closure and a regular mucosal wave.",
          ar: "الحالة الطبيعية: منظر تنظيري للمزمار. تبعيد أثناء التنفس، وتصويت مع انغلاق مزماري كامل وموجة مخاطية منتظمة.",
          uk: "Норма: ларингоскопічний вигляд голосової щілини. Абдукція під час дихання, фонація з повним змиканням і регулярною слизовою хвилею.",
          ru: "Норма: ларингоскопический вид голосовой щели. Абдукция при дыхании, фонация с полным смыканием и регулярной слизистой волной." } },
      { p: {
          de: "Das Problem: Auf einer Stimmlippe sitzt eine kleine gutartige Verdickung, ein Polyp. Die Stimmlippen können nicht mehr ganz schließen und schwingen unregelmäßig. Die Stimme klingt heiser und ermüdet schnell.",
          en: "The problem: a small benign lump, a polyp, sits on one vocal fold. The folds can no longer close completely and vibrate unevenly. The voice sounds hoarse and tires quickly.",
          ar: "المشكلة: توجد على إحدى الطيتين الصوتيتين كتلة حميدة صغيرة تسمى سليلة. لا تستطيع الطيتان الانغلاق تماماً وتهتزان بشكل غير منتظم، فيصبح الصوت مبحوحاً ويتعب بسرعة.",
          uk: "Проблема: на одній голосовій складці є невелике доброякісне потовщення, поліп. Складки більше не змикаються повністю й коливаються нерівномірно. Голос хрипкий і швидко втомлюється.",
          ru: "Проблема: на одной голосовой складке есть небольшое доброкачественное утолщение, полип. Складки больше не смыкаются полностью и колеблются неравномерно. Голос хриплый и быстро устаёт." },
        m: {
          de: "Pathologie: Stimmlippenpolyp am freien Rand im vorderen bis mittleren Drittel, inkompletter Glottisschluss, irreguläre Schwingung; Dysphonie.",
          en: "Pathology: vocal fold polyp on the free edge in the anterior to middle third, incomplete glottic closure, irregular vibration; dysphonia.",
          ar: "المرضيات: سليلة على الحافة الحرة للطية الصوتية في الثلث الأمامي إلى المتوسط، انغلاق مزماري غير كامل واهتزاز غير منتظم؛ بحة صوت.",
          uk: "Патологія: поліп голосової складки на вільному краї в передній–середній третині, неповне змикання, нерегулярні коливання; дисфонія.",
          ru: "Патология: полип голосовой складки на свободном крае в передней–средней трети, неполное смыкание, нерегулярные колебания; дисфония." } },
      { p: {
          de: "Der Eingriff: In Vollnarkose wird ein Metallrohr durch den Mund bis vor die Stimmlippen geschoben. Unter dem Mikroskop wird der Polyp mit sehr feinen Instrumenten abgetragen. Die Stimmlippe selbst wird geschont.",
          en: "The procedure: under general anaesthesia, a metal tube is passed through the mouth to just above the vocal folds. Under a microscope, the polyp is removed with very fine instruments. The vocal fold itself is spared.",
          ar: "الإجراء: تحت التخدير العام يُدخل أنبوب معدني عبر الفم حتى أمام الطيتين الصوتيتين. تحت المجهر تُستأصل السليلة بأدوات دقيقة جداً مع الحفاظ على الطية الصوتية نفسها.",
          uk: "Втручання: під загальним наркозом через рот до голосових складок вводять металеву трубку. Під мікроскопом поліп видаляють дуже тонкими інструментами. Саму складку зберігають.",
          ru: "Вмешательство: под общим наркозом через рот к голосовым складкам вводят металлическую трубку. Под микроскопом полип удаляют очень тонкими инструментами. Саму складку сохраняют." },
        m: {
          de: "Eingriff: Mikrolaryngoskopie in Intubationsnarkose (Stützlaryngoskopie), phonochirurgische Abtragung des Polypen unter Schonung des Lig. vocale, histologische Aufarbeitung.",
          en: "Procedure: suspension microlaryngoscopy under general anaesthesia, phonosurgical excision of the polyp sparing the vocal ligament, histological examination.",
          ar: "الإجراء: تنظير حنجرة مجهري معلّق تحت التخدير العام، استئصال السليلة بجراحة صوتية مع الحفاظ على الرباط الصوتي، ثم فحص نسيجي.",
          uk: "Втручання: опорна мікроларингоскопія під інтубаційним наркозом, фонохірургічне видалення поліпа зі збереженням голосової зв'язки, гістологічне дослідження.",
          ru: "Вмешательство: опорная микроларингоскопия под интубационным наркозом, фонохирургическое удаление полипа с сохранением голосовой связки, гистологическое исследование." } },
      { p: {
          de: "Danach: Die Stimmlippen schließen wieder vollständig und schwingen gleichmäßig. In den ersten Tagen soll die Stimme geschont werden, bitte auch nicht flüstern. Eine Stimmtherapie kann helfen, dass der Polyp nicht wiederkommt.",
          en: "Afterwards: the vocal folds close completely again and vibrate evenly. Rest your voice for the first days, and please do not whisper either. Voice therapy can help prevent the polyp from coming back.",
          ar: "بعد ذلك: تنغلق الطيتان الصوتيتان تماماً من جديد وتهتزان بانتظام. يجب إراحة الصوت في الأيام الأولى، ويُرجى عدم الهمس أيضاً. قد يساعد علاج الصوت على منع عودة السليلة.",
          uk: "Після цього: голосові складки знову повністю змикаються й коливаються рівномірно. У перші дні голос треба берегти, шепотіти теж не слід. Голосова терапія може допомогти уникнути рецидиву.",
          ru: "После этого: голосовые складки снова полностью смыкаются и колеблются равномерно. В первые дни голос нужно беречь, шептать тоже не следует. Голосовая терапия может помочь избежать рецидива." },
        m: {
          de: "Ergebnis: vollständiger Glottisschluss, regelmäßige Schleimhautwelle. Postoperative Stimmruhe, anschließend logopädische Stimmtherapie; stroboskopische Kontrolle.",
          en: "Result: complete glottic closure, regular mucosal wave. Post-operative voice rest followed by voice therapy; stroboscopic follow-up.",
          ar: "النتيجة: انغلاق مزماري كامل وموجة مخاطية منتظمة. راحة صوتية بعد الجراحة ثم علاج صوتي، مع متابعة بالتنظير الاصطرابي.",
          uk: "Результат: повне змикання, регулярна слизова хвиля. Післяопераційний голосовий спокій, далі фонопедія; стробоскопічний контроль.",
          ru: "Результат: полное смыкание, регулярная слизистая волна. Послеоперационный голосовой покой, затем фонопедия; стробоскопический контроль." } },
    ],
  },
};
Object.assign(PROC_TEXT, MORE_TEXT);
