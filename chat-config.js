/* Dental Armenia — chat assistant content (hy / ru / en)
   ------------------------------------------------------------------
   Quick-question buttons, partner doctors, the dentist-registration answer and the privacy
   answer use the texts below. All other free-text questions are answered by the Cloudflare
   Worker AI (see chat-widget.js). Edit this file to change the local answers.

   Intent format:
     I(id, priority, keywords, { hy:{...}, ru:{...}, en:{...} })
   Keywords: lower-case stems, matched as substrings of the visitor's text.
     A leading "^" means "word starts with" (e.g. "^дет").
     (Keywords are kept for reference; chat-widget.js no longer matches free text with them.)
   Answer object:
     t  — text ("\n" = new line)
     l  — links: [[label, url], ...]
     b  — buttons: ["req", serviceKey] | ["intent", id] | ["doctor"]
   Only facts that are on the site are used. No diagnoses, no prices,
   no invented data. Questions typed in the chat are sent to Cloudflare AI to generate
   an answer (phone numbers and e-mails are blocked in the browser); the chat widget
   itself does not store messages.
*/
(function () {
  "use strict";

  var PHONE = "+374 55 466266";
  var SITE = "https://dentalarmenia.com";
  var CONTACT_LINKS = {
    hy: [["📞 " + PHONE, "tel:+37455466266"], ["WhatsApp", "https://wa.me/37455466266"], ["Telegram", "https://t.me/dentalarmenia1"], ["Messenger", "https://m.me/dentalarmenia24"]],
    ru: [["📞 " + PHONE, "tel:+37455466266"], ["WhatsApp", "https://wa.me/37455466266"], ["Telegram", "https://t.me/dentalarmenia1"], ["Messenger", "https://m.me/dentalarmenia24"]],
    en: [["📞 " + PHONE, "tel:+37455466266"], ["WhatsApp", "https://wa.me/37455466266"], ["Telegram", "https://t.me/dentalarmenia1"], ["Messenger", "https://m.me/dentalarmenia24"]]
  };

  var intents = [];
  function I(id, pri, kw, a) { intents.push({ id: id, pri: pri, kw: kw, a: a }); }

  var SERVICES_ALL = ["therapy", "orthopedics", "surgery", "implant", "pediatric", "orthodontics"];

  /* ---------- small talk ---------- */
  I("greet", 1, ["^բարև", "բարի օր", "բարի երեկո", "բարի լույս", "ողջույն", "^hello", "^hi ", "^hey", "good morning", "good evening", "привет", "здравствуй", "добрый день", "добрый вечер", "salam", "barev"], {
    hy: { t: "Բարև Ձեզ։ Ինչո՞վ կարող եմ օգնել։", b: [["intent", "how"], ["intent", "services"], ["intent", "free"], ["intent", "which"]] },
    ru: { t: "Здравствуйте! Чем могу помочь?", b: [["intent", "how"], ["intent", "services"], ["intent", "free"], ["intent", "which"]] },
    en: { t: "Hello! How can I help you?", b: [["intent", "how"], ["intent", "services"], ["intent", "free"], ["intent", "which"]] }
  });
  I("thanks", 1, ["շնորհակալ", "մերսի", "thank", "спасибо", "благодар"], {
    hy: { t: "Խնդրեմ։ Եթե ուրիշ հարց ունեք, գրեք։", b: [["intent", "request"]] },
    ru: { t: "Пожалуйста! Если есть ещё вопросы, пишите.", b: [["intent", "request"]] },
    en: { t: "You are welcome! Write if you have other questions.", b: [["intent", "request"]] }
  });
  I("bye", 1, ["ցտեսություն", "հաջող", "^bye", "goodbye", "до свидания", "^пока"], {
    hy: { t: "Ցտեսություն։ Առողջ ժպիտ Ձեզ։" },
    ru: { t: "До свидания! Здоровой вам улыбки." },
    en: { t: "Goodbye! Wishing you a healthy smile." }
  });
  I("who", 2, ["ով ես", "ով եք", "who are you", "are you a bot", "are you human", "real person", "кто ты", "кто вы", "ты бот", "вы бот", "робот", "бот ли", "բոտ", "ռոբոտ", "живой человек"], {
    hy: { t: "Ես Dental Armenia-ի ավտոմատ օգնականն եմ, ոչ թե բժիշկ կամ կենդանի աշխատակից։ Պատասխանում եմ կայքի ծառայությունների և աշխատանքի մասին։ Ախտորոշում կամ բուժում չեմ նշանակում։", b: [["intent", "how"], ["intent", "contact"]] },
    ru: { t: "Я автоматический помощник Dental Armenia, а не врач и не живой сотрудник. Отвечаю об услугах сайта и о том, как мы работаем. Диагнозы и лечение не назначаю.", b: [["intent", "how"], ["intent", "contact"]] },
    en: { t: "I am the automatic assistant of Dental Armenia, not a doctor or a live staff member. I answer questions about the site's services and how we work. I do not give diagnoses or prescribe treatment.", b: [["intent", "how"], ["intent", "contact"]] }
  });
  I("lang", 2, ["լեզու", "english", "русском", "по-русски", "հայերեն խոս", "language", "speak russian", "speak english", "язык"], {
    hy: { t: "Կայքը և այս օգնականը հասանելի են հայերեն, ռուսերեն և անգլերեն։ Կայքի լեզուն կարող եք փոխել վերևի լեզվի կոճակներով։" },
    ru: { t: "Сайт и этот помощник доступны на армянском, русском и английском языках. Язык сайта можно сменить кнопками языка вверху страницы." },
    en: { t: "The site and this assistant are available in Armenian, Russian and English. You can change the site language with the language buttons at the top of the page." }
  });

  /* ---------- how we work / free / price ---------- */
  I("how", 5, ["ինչպես եք աշխատ", "ինչպես է աշխատ", "ինչպես աշխատ", "աշխատանքի սկզբունք", "սկզբունք", "ինչ եք անում", "ինչ է dental", "ինչ է դա", "how does", "how it works", "how do you work", "what is dental armenia", "what do you do", "как вы работа", "как это работа", "как работа", "принцип", "что вы делаете", "что такое dental", "inchpes ashxatum"], {
    hy: { t: "Dental Armenia-ն օգնում է գտնել համապատասխան ատամնաբույժ կամ կլինիկա Հայաստանում։\n1. Ընտրում եք ծառայությունը։\n2. Ուղարկում եք հայտը՝ անուն, հեռախոս, քաղաք։\n3. Մենք կապնվում ենք Ձեզ հետ, պարզում ենք իրավիճակը և քննարկում հնարավոր տարբերակները։\nԲուժման վերաբերյալ որոշումներն ընդունում է բժիշկը։", b: [["req"], ["intent", "free"]] },
    ru: { t: "Dental Armenia помогает найти подходящего стоматолога или клинику в Армении.\n1. Вы выбираете услугу.\n2. Отправляете заявку: имя, телефон, город.\n3. Мы связываемся с вами, уточняем ситуацию и обсуждаем возможные варианты.\nРешения о лечении принимает врач.", b: [["req"], ["intent", "free"]] },
    en: { t: "Dental Armenia helps you find a suitable dentist or clinic in Armenia.\n1. You choose a service.\n2. You send a request: name, phone, city.\n3. We contact you, learn about your situation and discuss the possible options.\nTreatment decisions are made by the doctor.", b: [["req"], ["intent", "free"]] }
  });
  I("free", 7, ["անվճար", "վճար", "ձրի", "free", "no charge", "do i pay", "бесплат", "платн", "платить", "anvchar", "anvcar"], {
    hy: { t: "Dental Armenia-ի միջոցով ատամնաբույժ կամ կլինիկա գտնելու ծառայությունն անվճար է։ Բուժման արժեքը որոշում է բժիշկը կամ կլինիկան։", b: [["req"], ["intent", "price"]] },
    ru: { t: "Услуга поиска стоматолога или клиники через Dental Armenia бесплатна. Стоимость лечения определяет врач или клиника.", b: [["req"], ["intent", "price"]] },
    en: { t: "The service of finding a dentist or clinic through Dental Armenia is free. The cost of treatment is set by the doctor or clinic.", b: [["req"], ["intent", "price"]] }
  });
  I("price", 6, ["արժե", "^գին", "գնով", "գները", "քանի դրամ", "ինչ գին", "դրամ", "price", "cost", "how much", "pricing", "сколько", "стоим", "^цен", "прайс", "gin "], {
    hy: { t: "Կոնկրետ գներ այստեղ չենք նշում. արժեքը կախված է կոնկրետ դեպքից, ընտրված մասնագետից և օգտագործվող նյութերից։ Մանրամասները կճշտվեն զրույցի ընթացքում։\nՆշենք՝ Dental Armenia-ի միջոցով մասնագետ գտնելը անվճար է, իսկ բուժման արժեքը որոշում է բժիշկը կամ կլինիկան։", b: [["req"], ["intent", "contact"]] },
    ru: { t: "Конкретные цены здесь не указываем: стоимость зависит от случая, выбранного специалиста и используемых материалов. Подробности уточняются в разговоре.\nНапомним: поиск специалиста через Dental Armenia бесплатен, а стоимость лечения определяет врач или клиника.", b: [["req"], ["intent", "contact"]] },
    en: { t: "We do not list specific prices here: the cost depends on the case, the chosen specialist and the materials used. Details are clarified in conversation.\nFinding a specialist through Dental Armenia is free, while the cost of treatment is set by the doctor or clinic.", b: [["req"], ["intent", "contact"]] }
  });

  /* ---------- services ---------- */
  I("services", 4, ["ծառայությ", "ինչ ունեք", "ինչ եք առաջարկ", "ինչով եք զբաղվ", "services", "what do you offer", "what services", "услуг", "что вы предлага", "направлени"], {
    hy: { t: "Կարող եք դիմել հետևյալ ուղղություններով՝ թերապիա, օրթոպեդիա, վիրաբուժություն, իմպլանտացիա, մանկական ստոմատոլոգիա, օրթոդոնտիա, ինչպես նաև ատամների մաքրում և սպիտակեցում։ Ընտրեք ուղղությունը՝ մանրամասների համար։", b: [["intent", "therapy"], ["intent", "orthopedics"], ["intent", "surgery"], ["intent", "implant"], ["intent", "pediatric"], ["intent", "orthodontics"], ["intent", "cleaning"], ["intent", "whitening"]] },
    ru: { t: "Вы можете обратиться по направлениям: терапия, ортопедия, хирургия, имплантация, детская стоматология, ортодонтия, а также чистка и отбеливание зубов. Выберите направление, чтобы узнать подробнее.", b: [["intent", "therapy"], ["intent", "orthopedics"], ["intent", "surgery"], ["intent", "implant"], ["intent", "pediatric"], ["intent", "orthodontics"], ["intent", "cleaning"], ["intent", "whitening"]] },
    en: { t: "You can apply for: general dentistry (therapy), prosthodontics, oral surgery, dental implants, pediatric dentistry, orthodontics, as well as teeth cleaning and whitening. Choose a service to learn more.", b: [["intent", "therapy"], ["intent", "orthopedics"], ["intent", "surgery"], ["intent", "implant"], ["intent", "pediatric"], ["intent", "orthodontics"], ["intent", "cleaning"], ["intent", "whitening"]] }
  });
  I("therapy", 3, ["թերապ", "կարիես", "լցում", "լցնել", "նյարդ", "ատամի բուժ", "therapy", "caries", "cavity", "cavities", "filling", "root canal", "терап", "кариес", "пломб", "лечение зуб"], {
    hy: { t: "Թերապիա (թերապևտիկ ստոմատոլոգիա)՝ ատամների բուժման հիմնական ուղղությունն է, օրինակ՝ կարիեսի և լցման հետ կապված հարցերով դիմում են այստեղ։ Կոնկրետ իրավիճակում ինչ է պետք՝ կորոշի բժիշկը զննումից հետո։", b: [["req", "therapy"], ["intent", "which"]] },
    ru: { t: "Терапия (терапевтическая стоматология) — основное направление лечения зубов; сюда обычно обращаются, например, по вопросам кариеса и пломбирования. Что нужно в вашем случае, решит врач после осмотра.", b: [["req", "therapy"], ["intent", "which"]] },
    en: { t: "Therapy (general dentistry) is the main area of dental treatment; people usually come here, for example, with questions about cavities and fillings. What you need in your case will be decided by the doctor after an examination.", b: [["req", "therapy"], ["intent", "which"]] }
  });
  I("orthopedics", 3, ["օրթոպեդ", "պրոթեզ", "ծածկ", "թագ", "կամրջակ", "ատամնաշար", "orthoped", "prosthe", "crown", "bridge", "denture", "veneer", "ортопед", "протез", "коронк", "мостовид", "виниры"], {
    hy: { t: "Օրթոպեդիա՝ ատամների վերականգնում, օրինակ՝ ծածկեր, կամրջակներ, պրոթեզներ։ Թե որ տարբերակն է հարմար՝ կորոշի բժիշկը զննումից հետո։", b: [["req", "orthopedics"], ["intent", "implant"]] },
    ru: { t: "Ортопедия — восстановление зубов, например коронки, мосты, протезы. Какой вариант подходит, решит врач после осмотра.", b: [["req", "orthopedics"], ["intent", "implant"]] },
    en: { t: "Prosthodontics (orthopedics) is the restoration of teeth, for example crowns, bridges and dentures. Which option suits you will be decided by the doctor after an examination.", b: [["req", "orthopedics"], ["intent", "implant"]] }
  });
  I("surgery", 3, ["վիրաբու", "հեռաց", "հանել", "հանում", "իմաստության", "surgery", "surgeon", "extract", "wisdom", "pull out", "remove a tooth", "хирург", "удал", "мудрост", "вырвать"], {
    hy: { t: "Վիրաբուժություն՝ վիրաբուժական միջամտություններ, օրինակ՝ ատամի հեռացում։ Նման միջամտությունները սովորաբար կատարվում են տեղային անզգայացմամբ, իսկ մանրամասները բժիշկը կբացատրի նախապես։ Զգացողությունները անհատական են։", b: [["req", "surgery"], ["intent", "urgent"]], l: [["Ատամի հեռացումից հետո՝ խնամքի կանոններ", SITE + "/blog/after-extraction.html"]] },
    ru: { t: "Хирургия — хирургические вмешательства, например удаление зуба. Такие вмешательства обычно проводят под местной анестезией, а подробности врач объяснит заранее. Ощущения индивидуальны.", b: [["req", "surgery"], ["intent", "urgent"]], l: [["После удаления зуба: правила ухода", SITE + "/blog/ru/after-extraction.html"]] },
    en: { t: "Oral surgery covers surgical procedures, for example tooth extraction. Such procedures are usually done under local anesthesia, and the doctor will explain the details in advance. Sensations are individual.", b: [["req", "surgery"], ["intent", "urgent"]], l: [["After a tooth extraction: care rules", SITE + "/blog/en/after-extraction.html"]] }
  });
  I("implant", 4, ["իմպլանտ", "implant", "имплант", "իմպլ"], {
    hy: { t: "Իմպլանտացիա՝ բացակայող ատամների վերականգնում իմպլանտով։ Արժեքը կախված է կոնկրետ դեպքից, ընտրված մասնագետից և նյութերից. մանրամասները կճշտվեն զրույցի ընթացքում։ Կարող եք կարդալ նաև իմպլանտացիայի մասին մեր էջը։", b: [["req", "implant"], ["intent", "price"]], l: [["Իմպլանտացիա", SITE + "/implantation"]] },
    ru: { t: "Имплантация — восстановление отсутствующих зубов с помощью имплантов. Стоимость зависит от случая, специалиста и материалов; подробности уточняются в разговоре. Подробнее — на нашей странице об имплантации.", b: [["req", "implant"], ["intent", "price"]], l: [["Имплантация зубов", SITE + "/implantation-ru"]] },
    en: { t: "Dental implants restore missing teeth. The cost depends on the case, the specialist and the materials; details are clarified in conversation. You can also read our page about implants.", b: [["req", "implant"], ["intent", "price"]], l: [["Dental implants", SITE + "/implantation-en"]] }
  });
  I("pediatric", 3, ["երեխ", "մանկ", "մանուկ", "փոքրիկ", "child", "kid", "pediatric", "paediatric", "baby", "toddler", "^дет", "ребен", "ребён", "малыш", "ребенк"], {
    hy: { t: "Մանկական ստոմատոլոգիա՝ երեխաների ատամների խնամք և բուժում։ Երեխայի համար կարող եք թողնել հայտ, և մենք կօգնենք գտնել համապատասխան մասնագետ։", b: [["req", "pediatric"]], l: [["Երեխայի առաջին այցը ատամնաբույժի մոտ", SITE + "/blog/child-first-visit.html"]] },
    ru: { t: "Детская стоматология — уход за зубами детей и их лечение. Для ребёнка можно оставить заявку, и мы поможем найти подходящего специалиста.", b: [["req", "pediatric"]], l: [["Первый визит ребёнка к стоматологу", SITE + "/blog/ru/child-first-visit.html"]] },
    en: { t: "Pediatric dentistry covers dental care and treatment for children. You can leave a request for your child and we will help you find a suitable specialist.", b: [["req", "pediatric"]], l: [["Your child's first dental visit", SITE + "/blog/en/child-first-visit.html"]] }
  });
  I("orthodontics", 3, ["օրթոդոնտ", "կծվածք", "բրեկետ", "թեք ատամ", "ծուռ", "ուղղել", "braces", "orthodont", "crooked", "bite", "aligner", "straighten", "ортодонт", "брекет", "прикус", "кривы", "выровн", "элайнер"], {
    hy: { t: "Օրթոդոնտիա՝ ատամների դիրքի և կծվածքի ուղղում, օրինակ՝ բրեկետներով։ Թե ինչ տարբերակ է հարմար՝ կորոշի օրթոդոնտը զննումից հետո։", b: [["req", "orthodontics"]] },
    ru: { t: "Ортодонтия — исправление положения зубов и прикуса, например брекетами. Какой вариант подходит, решит ортодонт после осмотра.", b: [["req", "orthodontics"]] },
    en: { t: "Orthodontics is the correction of tooth position and bite, for example with braces. Which option suits you will be decided by the orthodontist after an examination.", b: [["req", "orthodontics"]] }
  });
  I("cleaning", 3, ["մաքրում", "ատամնաքար", "ատամնափառ", "clean", "tartar", "plaque", "scaling", "hygien", "чистк", "камн", "налет", "налёт", "гигиен"], {
    hy: { t: "Ատամների մաքրում՝ մասնագիտական հիգիենա։ Արդյոք այն անհրաժեշտ է Ձեզ՝ կորոշի բժիշկը։", b: [["req", "cleaning"]], l: [["Ատամնաքար՝ պատճառներ և հեռացում", SITE + "/blog/dental-tartar.html"]] },
    ru: { t: "Чистка зубов — профессиональная гигиена. Нужна ли она вам, решит врач.", b: [["req", "cleaning"]], l: [["Зубной камень: причины и удаление", SITE + "/blog/ru/dental-tartar.html"]] },
    en: { t: "Teeth cleaning is professional dental hygiene. Whether you need it is for the doctor to decide.", b: [["req", "cleaning"]], l: [["Dental tartar: causes and removal", SITE + "/blog/en/dental-tartar.html"]] }
  });
  I("whitening", 3, ["սպիտակեց", "whiten", "bleach", "отбел"], {
    hy: { t: "Ատամների սպիտակեցում։ Արդյոք այն հարմար է Ձեզ՝ կորոշի բժիշկը զննումից հետո։", b: [["req", "whitening"]] },
    ru: { t: "Отбеливание зубов. Подходит ли оно вам, решит врач после осмотра.", b: [["req", "whitening"]] },
    en: { t: "Teeth whitening. Whether it suits you will be decided by the doctor after an examination.", b: [["req", "whitening"]] }
  });

  /* ---------- guidance: which specialist ---------- */
  I("which", 6, ["ո՞ր մասնագետ", "որ մասնագետ", "ինչ մասնագետ", "ում դիմել", "ում մոտ", "որ բժիշկ", "ինչ բժիշկ", "ինչ մասնագիտ", "which specialist", "which doctor", "what specialist", "who should i see", "what kind of dentist", "what type of dentist", "which dentist", "какому врачу", "к какому", "какой специалист", "какой врач", "кому обратиться", "к кому"], {
    hy: { t: "Կողմնորոշվելու համար ընտրեք, թե ինչն է Ձեզ անհանգստացնում։ Ես կասեմ՝ սովորաբար ինչ ուղղության մասնագետի են դիմում։ Սա ախտորոշում չէ. կոնկրետ իրավիճակը կպարզի բժիշկը զննումից հետո։", b: [["intent", "pain"], ["intent", "gums"], ["intent", "missing"], ["intent", "surgery"], ["intent", "pediatric"], ["intent", "orthodontics"], ["intent", "cleaning"], ["intent", "orthopedics"]] },
    ru: { t: "Чтобы сориентироваться, выберите, что вас беспокоит. Я подскажу, к специалисту какого направления обычно обращаются. Это не диагноз: конкретную ситуацию выяснит врач после осмотра.", b: [["intent", "pain"], ["intent", "gums"], ["intent", "missing"], ["intent", "surgery"], ["intent", "pediatric"], ["intent", "orthodontics"], ["intent", "cleaning"], ["intent", "orthopedics"]] },
    en: { t: "To help you find your way, choose what is bothering you. I will tell you which type of specialist people usually go to. This is not a diagnosis: the doctor will clarify your specific situation after an examination.", b: [["intent", "pain"], ["intent", "gums"], ["intent", "missing"], ["intent", "surgery"], ["intent", "pediatric"], ["intent", "orthodontics"], ["intent", "cleaning"], ["intent", "orthopedics"]] }
  });
  I("pain", 5, ["ցավ", "ցավում", "ցավոտ", "զգայուն", "ատամս", "ատամիս", "toothache", "tooth ache", "hurts", "pain", "sensitive", "sensitivity", "болит", "боль", "зуб болит", "чувствительн"], {
    hy: { t: "Ցավը կարող է տարբեր պատճառներ ունենալ, և ես չեմ կարող ասել՝ ինչն է պատճառը։ Սովորաբար այդ դեպքում դիմում են թերապևտ ատամնաբույժի. նա կզննի և կորոշի հաջորդ քայլերը։\nԵթե ցավին ուղեկցում են դեմքի այտուց, բարձր ջերմություն կամ կուլ տալու/շնչելու դժվարություն՝ անմիջապես դիմեք շտապ օգնության (112)։", b: [["req", "therapy"], ["intent", "urgent"]], l: [["Ատամների զգայունություն՝ պատճառներ և լուծումներ", SITE + "/blog/tooth-sensitivity.html"]] },
    ru: { t: "Боль может иметь разные причины, и я не могу сказать, что именно её вызывает. Обычно в таком случае обращаются к стоматологу-терапевту: он осмотрит и определит дальнейшие шаги.\nЕсли боль сопровождается отёком лица, высокой температурой или трудностями с глотанием или дыханием — немедленно обратитесь за неотложной помощью (112).", b: [["req", "therapy"], ["intent", "urgent"]], l: [["Чувствительность зубов: причины и решения", SITE + "/blog/ru/tooth-sensitivity.html"]] },
    en: { t: "Pain can have many causes, and I cannot say what is causing yours. People usually see a general dentist (therapist) in this case: they will examine you and decide on the next steps.\nIf the pain comes with facial swelling, a high fever, or difficulty swallowing or breathing, seek emergency help right away (112).", b: [["req", "therapy"], ["intent", "urgent"]], l: [["Tooth sensitivity: causes and what to do", SITE + "/blog/en/tooth-sensitivity.html"]] }
  });
  I("gums", 5, ["լինդ", "լնդ", "արյունահոս", "gum", "bleeding", "десн", "кровоточ"], {
    hy: { t: "Լնդերի հետ կապված անհանգստության պատճառը կարող է պարզել միայն բժիշկը։ Սովորաբար դիմում են թերապևտ ատամնաբույժի, և հնարավոր է՝ անհրաժեշտ լինի նաև մասնագիտական մաքրում։", b: [["req", "therapy"], ["intent", "cleaning"]], l: [["Լնդի արյունահոսություն", SITE + "/blog/bleeding-gums.html"]] },
    ru: { t: "Причину беспокойства, связанного с дёснами, может выяснить только врач. Обычно обращаются к стоматологу-терапевту; возможно, понадобится и профессиональная чистка.", b: [["req", "therapy"], ["intent", "cleaning"]], l: [["Кровоточивость дёсен", SITE + "/blog/ru/bleeding-gums.html"]] },
    en: { t: "Only a doctor can find the reason for gum problems. People usually see a general dentist (therapist), and professional cleaning may also be needed.", b: [["req", "therapy"], ["intent", "cleaning"]], l: [["Bleeding gums", SITE + "/blog/en/bleeding-gums.html"]] }
  });
  I("missing", 5, ["բացակայ", "ատամ չունեմ", "կորցրել եմ ատամ", "ատամ չկա", "missing tooth", "lost a tooth", "lost tooth", "no tooth", "нет зуба", "потерял зуб", "потеряла зуб", "отсутству", "выпал"], {
    hy: { t: "Բացակայող ատամը կարելի է վերականգնել տարբեր եղանակներով, օրինակ՝ իմպլանտով կամ պրոթեզավորմամբ։ Թե որն է հարմար՝ կորոշի բժիշկը զննումից հետո։ Սովորաբար դիմում են իմպլանտացիայի կամ օրթոպեդիայի մասնագետի։", b: [["req", "implant"], ["intent", "implant"], ["intent", "orthopedics"]] },
    ru: { t: "Отсутствующий зуб можно восстановить разными способами, например имплантом или протезированием. Что подойдёт, решит врач после осмотра. Обычно обращаются к специалисту по имплантации или ортопеду.", b: [["req", "implant"], ["intent", "implant"], ["intent", "orthopedics"]] },
    en: { t: "A missing tooth can be restored in different ways, for example with an implant or a prosthesis. Which one suits you will be decided by the doctor after an examination. People usually see an implant or prosthodontics specialist.", b: [["req", "implant"], ["intent", "implant"], ["intent", "orthopedics"]] }
  });
  I("urgent", 9, ["դեմքի այտուց", "այտուց", "այտվել", "դժվար շնչ", "շնչել չեմ", "կուլ տալ", "բարձր ջերմ", "ուժեղ արյուն", "ուշագնաց", "swelling", "swollen", "difficulty breathing", "can't breathe", "cannot breathe", "trouble swallowing", "high fever", "heavy bleeding", "emergency", "urgent", "knocked out", "отёк", "отек", "опухл", "трудно дышать", "не могу дышать", "трудно глотать", "высокая температура", "сильное кровотечение", "срочно", "неотложн", "շտապ"], {
    hy: { t: "Եթե ունեք դեմքի կամ պարանոցի այտուց, շնչելու կամ կուլ տալու դժվարություն, բարձր ջերմություն կամ ուժեղ արյունահոսություն՝ անմիջապես կանչեք շտապ օգնություն (112) կամ դիմեք մոտակա շտապ օգնության բաժին։ Ես ավտոմատ օգնական եմ և չեմ կարող գնահատել Ձեր վիճակը։\nՈչ շտապ դեպքում կարող եք թողնել հայտ՝ ատամնաբույժ գտնելու համար։", b: [["req"], ["intent", "contact"]] },
    ru: { t: "Если у вас отёк лица или шеи, трудности с дыханием или глотанием, высокая температура или сильное кровотечение — немедленно вызовите скорую помощь (112) или обратитесь в ближайшее отделение неотложной помощи. Я автоматический помощник и не могу оценить ваше состояние.\nВ несрочной ситуации можно оставить заявку, чтобы найти стоматолога.", b: [["req"], ["intent", "contact"]] },
    en: { t: "If you have swelling of the face or neck, difficulty breathing or swallowing, a high fever or heavy bleeding, call emergency services (112) right away or go to the nearest emergency department. I am an automatic assistant and cannot assess your condition.\nIn a non-urgent case you can leave a request to find a dentist.", b: [["req"], ["intent", "contact"]] }
  });

  /* ---------- partners / request / contact ---------- */
  I("partners", 5, ["գործընկեր", "բժիշկներ", "ատամնաբույժներ", "ձեր բժիշկ", "partner", "your doctors", "your dentists", "doctors", "dentists", "партнер", "партнёр", "врачи", "стоматологи", "ваши врач"], {
    hy: { t: "" }, ru: { t: "" }, en: { t: "" }   /* built dynamically from window.PARTNERS in chat-widget.js */
  });
  I("request", 6, ["հայտ", "գրանցվ", "այց", "ժամադր", "ուզում եմ դիմել", "ցանկանում եմ", "request", "appointment", "book", "sign up", "want to apply", "заяв", "запис", "приём", "прием", "хочу обратиться"], {
    hy: { t: "Հայտ թողնելու համար կբացեմ հայտի ձևը։ Անունը, հեռախոսահամարը, քաղաքը և մյուս տվյալները լրացնում եք Դուք՝ ձևի մեջ (ոչ այս չաթում)։ Մենք կապնվում ենք Ձեզ հետ և օգնում գտնել համապատասխան ատամնաբույժ։", b: [["req"]] },
    ru: { t: "Чтобы оставить заявку, я открою форму. Имя, телефон, город и остальные данные вы заполняете сами — в форме, а не в этом чате. Мы свяжемся с вами и поможем найти подходящего стоматолога.", b: [["req"]] },
    en: { t: "To leave a request I will open the request form. You fill in your name, phone, city and other details yourself in the form, not in this chat. We will contact you and help you find a suitable dentist.", b: [["req"]] }
  });
  I("contact", 5, ["կապ", "հեռախոս", "զանգ", "whatsapp", "telegram", "contact", "phone", "call", "number", "связ", "телефон", "позвон", "номер", "контакт", "whats app"], {
    hy: { t: "Կապվեք մեզ հետ՝ հեռախոս և WhatsApp՝ " + PHONE + "։ Կարող եք գրել նաև Telegram-ով կամ Messenger-ով։", l: CONTACT_LINKS.hy },
    ru: { t: "Свяжитесь с нами: телефон и WhatsApp — " + PHONE + ". Также можно написать в Telegram или Messenger.", l: CONTACT_LINKS.ru },
    en: { t: "Contact us by phone or WhatsApp: " + PHONE + ". You can also write to us on Telegram or Messenger.", l: CONTACT_LINKS.en }
  });
  I("hours", 5, ["աշխատաժամ", "ժամը քանի", "երբ եք աշխատ", "working hours", "opening hours", "open now", "when are you open", "часы работы", "график работы", "до скольки", "когда вы работаете", "режим работы"], {
    hy: { t: "Աշխատանքային ժամերի վերաբերյալ ճշգրիտ տվյալ այստեղ չունեմ։ Գրեք կամ զանգահարեք մեզ, և կպատասխանենք։", l: CONTACT_LINKS.hy, b: [["req"]] },
    ru: { t: "Точных данных о часах работы у меня здесь нет. Напишите или позвоните нам, и мы ответим.", l: CONTACT_LINKS.ru, b: [["req"]] },
    en: { t: "I do not have exact working hours here. Write or call us and we will answer.", l: CONTACT_LINKS.en, b: [["req"]] }
  });
  I("where", 4, ["որտեղ", "հասցե", "քաղաք", "երևան", "գյումրի", "վանաձոր", "yerevan", "gyumri", "address", "where are you", "location", "which city", "город", "где", "адрес", "ереван"], {
    hy: { t: "Dental Armenia-ն օգնում է գտնել ատամնաբույժ Հայաստանում։ Կոնկրետ քաղաքի կամ հասցեի հարցը ճշտելու համար թողեք հայտ՝ նշելով Ձեր քաղաքը, և մենք կապնվենք Ձեզ հետ։", b: [["req"], ["intent", "contact"]] },
    ru: { t: "Dental Armenia помогает найти стоматолога в Армении. Чтобы уточнить конкретный город или адрес, оставьте заявку с указанием вашего города, и мы свяжемся с вами.", b: [["req"], ["intent", "contact"]] },
    en: { t: "Dental Armenia helps you find a dentist in Armenia. To clarify a specific city or address, leave a request with your city and we will contact you.", b: [["req"], ["intent", "contact"]] }
  });
  /* dentist registration: opens the site's own doctor form («Բժշկի գրանցում» / «Регистрация врача» / "Dentist registration") */
  I("dentistjoin", 8, ["ես բժիշկ եմ", "ես ատամնաբույժ եմ", "բժիշկ եմ", "ատամնաբույժ եմ", "բժիշկների համար", "գրանցվել որպես", "համագործակց", "i am a dentist", "i'm a dentist", "i am a doctor", "i'm a doctor", "for dentists", "for doctors", "join as", "cooperat", "я врач", "я стоматолог", "для врачей", "для стоматологов", "сотрудничеств", "зарегистрироваться как"], {
    hy: { t: "Եթե ատամնաբույժ եք, սեղմեք ստորև կոճակը. կբացվի «Բժշկի գրանցում» ձևը։ Բժշկի գրանցումն անվճար է։", b: [["doctor"]] },
    ru: { t: "Если вы стоматолог, нажмите кнопку ниже — откроется форма «Регистрация врача». Регистрация стоматолога бесплатна.", b: [["doctor"]] },
    en: { t: "If you are a dentist, press the button below to open the “Dentist registration” form. Registration for dentists is free.", b: [["doctor"]] }
  });
  /* privacy: must match the real data flow (questions → Cloudflare AI; no phone / e-mail; forms → Google Sheets) */
  I("privacy", 6, ["գաղտնի", "անձնական տվյալ", "տվյալները պահ", "privacy", "personal data", "my data", "data protection", "конфиденц", "персональн", "мои данные", "данные хран"], {
    hy: { t: "Այս չաթում մի գրեք անձնական կամ առողջական տվյալներ։ Հեռախոսահամարներն ու էլ. փոստի հասցեները չաթը չի ուղարկում։ Ձեր հարցերն ուղարկվում են Cloudflare AI-ին՝ պատասխան ստեղծելու համար, իսկ կայքի չաթը հաղորդագրությունները չի պահպանում։ Անունը, հեռախոսահամարը և մյուս տվյալները լրացրեք միայն հայտի ձևում։ Մանրամասները՝ գաղտնիության քաղաքականությունում։", l: [["Գաղտնիության քաղաքականություն", SITE + "/privacy-policy.html"]] },
    ru: { t: "Не пишите в этом чате личные или медицинские данные. Номера телефонов и адреса e-mail чат не отправляет. Ваши вопросы передаются Cloudflare AI для создания ответа, а сам чат на сайте сообщения не сохраняет. Имя, телефон и другие данные указывайте только в форме заявки. Подробнее — в политике конфиденциальности.", l: [["Политика конфиденциальности", SITE + "/privacy-policy-ru.html"]] },
    en: { t: "Please do not write personal or health data in this chat. The chat does not send phone numbers or e-mail addresses. Your questions are sent to Cloudflare AI to generate an answer, and the chat on the site does not save messages. Enter your name, phone and other details only in the request form. See the privacy policy for details.", l: [["Privacy policy", SITE + "/privacy-policy-en.html"]] }
  });
  I("diagnose", 8, ["ախտորոշ", "ինչ հիվանդ", "ինչ է ինձ", "դեղ", "հակաբիոտ", "ինչ խմեմ", "ինչ անեմ", "diagnos", "what do i have", "what is wrong", "medicine", "medication", "antibiotic", "prescribe", "what should i take", "диагноз", "что со мной", "лекарств", "антибиот", "что принять", "что делать", "назнач"], {
    hy: { t: "Ես ավտոմատ օգնական եմ. ախտորոշում չեմ դնում և դեղեր կամ բուժում չեմ նշանակում։ Դա անում է միայն բժիշկը զննումից հետո։ Կարող եմ օգնել կողմնորոշվել՝ ինչ մասնագետի դիմել, և թողնել հայտ։", b: [["intent", "which"], ["req"], ["intent", "urgent"]] },
    ru: { t: "Я автоматический помощник: не ставлю диагнозы и не назначаю лекарства или лечение. Это делает только врач после осмотра. Могу помочь сориентироваться, к какому специалисту обратиться, и оставить заявку.", b: [["intent", "which"], ["req"], ["intent", "urgent"]] },
    en: { t: "I am an automatic assistant: I do not give diagnoses or prescribe medicine or treatment. Only a doctor can do that after an examination. I can help you work out which specialist to see and leave a request.", b: [["intent", "which"], ["req"], ["intent", "urgent"]] }
  });
  I("blog", 4, ["խորհուրդ", "հոդված", "բլոգ", "tips", "article", "blog", "advice", "совет", "статья", "статьи"], {
    hy: { t: "Ատամների խնամքի մասին օգտակար հոդվածներ կգտնեք մեր «Խորհուրդներ» բաժնում։", l: [["Խորհուրդներ", SITE + "/blog/"]] },
    ru: { t: "Полезные статьи об уходе за зубами — в нашем разделе «Советы».", l: [["Советы", SITE + "/blog/ru/"]] },
    en: { t: "You will find useful articles about dental care in our Tips section.", l: [["Tips", SITE + "/blog/en/"]] }
  });

  /* ---------- UI texts ---------- */
  var ui = {
    hy: {
      title: "Dental Armenia օգնական", badge: "Ավտոմատ օգնական",
      notice: "Մի՛ ուղարկեք անձնական կամ առողջական տվյալներ։ Հաղորդագրություններն ուղարկվում են Cloudflare AI-ին՝ պատասխան ստեղծելու համար։ Մանրամասները՝ Գաղտնիության քաղաքականությունում։",
      placeholder: "Գրեք Ձեր հարցը…", send: "Ուղարկել", open: "Բացել չաթը՝ Dental Armenia օգնական", close: "Փակել չաթը", input: "Ձեր հարցը", typing: "Օգնականը գրում է…",
      welcome: "Բարև Ձեզ։ Ես Dental Armenia-ի ավտոմատ օգնականն եմ։ Կարող եմ պատմել մեր ծառայությունների ու աշխատանքի մասին և օգնել կողմնորոշվել։ Բժշկական խորհուրդ կամ ախտորոշում չեմ տալիս։ Ընտրեք թեմա կամ գրեք հարցը։",
      fallback: "Չհասկացա հարցը։ Փորձեք այլ կերպ ձևակերպել կամ ընտրեք թեմա։ Կարող եք նաև գրել մեզ՝ կպատասխանենք։",
      pii: "Խնդրում եմ այստեղ մի գրեք հեռախոսահամար, էլ. փոստ կամ առողջական տվյալներ։ Հայտի համար բացեք ձևը։",
      empty: "Հայտի ձևը չի բացվում։ Գրեք մեզ WhatsApp-ով։",
      partnersTitle: "Մեր գործընկեր բժիշկները՝",
      partnersNone: "Գործընկեր բժիշկների ցանկը դեռ պատրաստվում է։ Հայտ թողնելու դեպքում մենք կօգնենք գտնել համապատասխան ատամնաբույժ։",
      partnersLink: "Տեսնել բժիշկներին կայքում",
      btn: { req: "Թողնել հայտ", doctor: "Գրանցվել որպես բժիշկ" },
      chip: { how: "Ինչպես է աշխատում", services: "Ծառայություններ", free: "Անվճար է՞", which: "Ո՞ր մասնագետին դիմել", partners: "Գործընկեր բժիշկներ", request: "Թողնել հայտ", contact: "Կապ", price: "Գները", urgent: "Շտապ դեպք", dentistjoin: "Ես բժիշկ եմ", privacy: "Գաղտնիություն", blog: "Խորհուրդներ",
        therapy: "Թերապիա", orthopedics: "Օրթոպեդիա", surgery: "Վիրաբուժություն", implant: "Իմպլանտացիա", pediatric: "Մանկական", orthodontics: "Օրթոդոնտիա", cleaning: "Մաքրում", whitening: "Սպիտակեցում",
        pain: "Ատամս ցավում է", gums: "Լինդերի խնդիր", missing: "Ատամ է բացակայում" },
      quick: ["how", "services", "free", "which", "partners", "request"]
    },
    ru: {
      title: "Помощник Dental Armenia", badge: "Автоматический помощник",
      notice: "Не отправляйте личные или медицинские данные. Сообщения передаются Cloudflare AI для создания ответа. Подробнее — в Политике конфиденциальности.",
      placeholder: "Напишите ваш вопрос…", send: "Отправить", open: "Открыть чат: помощник Dental Armenia", close: "Закрыть чат", input: "Ваш вопрос", typing: "Помощник печатает…",
      welcome: "Здравствуйте! Я автоматический помощник Dental Armenia. Могу рассказать об услугах и о том, как мы работаем, и помочь сориентироваться. Медицинских советов и диагнозов не даю. Выберите тему или напишите вопрос.",
      fallback: "Не совсем понял вопрос. Попробуйте переформулировать или выберите тему. Вы также можете написать нам — мы ответим.",
      pii: "Пожалуйста, не пишите здесь телефон, e-mail или медицинские данные. Для заявки откройте форму.",
      empty: "Форма заявки не открывается. Напишите нам в WhatsApp.",
      partnersTitle: "Наши врачи-партнёры:",
      partnersNone: "Список врачей-партнёров пока готовится. Оставьте заявку, и мы поможем найти подходящего стоматолога.",
      partnersLink: "Посмотреть врачей на сайте",
      btn: { req: "Оставить заявку", doctor: "Регистрация врача" },
      chip: { how: "Как это работает", services: "Услуги", free: "Это бесплатно?", which: "К какому специалисту", partners: "Врачи-партнёры", request: "Оставить заявку", contact: "Контакты", price: "Цены", urgent: "Срочный случай", dentistjoin: "Я врач", privacy: "Конфиденциальность", blog: "Советы",
        therapy: "Терапия", orthopedics: "Ортопедия", surgery: "Хирургия", implant: "Имплантация", pediatric: "Детская", orthodontics: "Ортодонтия", cleaning: "Чистка", whitening: "Отбеливание",
        pain: "Болит зуб", gums: "Проблемы с дёснами", missing: "Нет зуба" },
      quick: ["how", "services", "free", "which", "partners", "request"]
    },
    en: {
      title: "Dental Armenia Assistant", badge: "Automatic assistant",
      notice: "Do not send personal or medical information. Messages are sent to Cloudflare AI to generate a response. See our Privacy Policy for details.",
      placeholder: "Type your question…", send: "Send", open: "Open chat: Dental Armenia assistant", close: "Close chat", input: "Your question", typing: "The assistant is typing…",
      welcome: "Hello! I am the automatic assistant of Dental Armenia. I can tell you about our services and how we work, and help you find your way. I do not give medical advice or diagnoses. Choose a topic or type your question.",
      fallback: "I did not quite get that. Try rephrasing it or choose a topic. You can also write to us and we will answer.",
      pii: "Please do not write a phone number, e-mail or health details here. Open the form to leave a request.",
      empty: "The request form could not be opened. Please write to us on WhatsApp.",
      partnersTitle: "Our partner dentists:",
      partnersNone: "The list of partner dentists is being prepared. Leave a request and we will help you find a suitable dentist.",
      partnersLink: "See the dentists on the site",
      btn: { req: "Leave a request", doctor: "Dentist registration" },
      chip: { how: "How it works", services: "Services", free: "Is it free?", which: "Which specialist", partners: "Partner dentists", request: "Leave a request", contact: "Contact", price: "Prices", urgent: "Urgent case", dentistjoin: "I am a dentist", privacy: "Privacy", blog: "Tips",
        therapy: "Therapy", orthopedics: "Prosthodontics", surgery: "Surgery", implant: "Implants", pediatric: "Pediatric", orthodontics: "Orthodontics", cleaning: "Cleaning", whitening: "Whitening",
        pain: "Tooth pain", gums: "Gum problems", missing: "Missing tooth" },
      quick: ["how", "services", "free", "which", "partners", "request"]
    }
  };

  /* service key → <option value> of the existing #patientService select */
  var serviceValues = {
    therapy: "Թերապիա", orthopedics: "Օրթոպեդիա", surgery: "Վիրաբուժություն", implant: "Իմպլանտացիա",
    pediatric: "Մանկական ստոմատոլոգիա", orthodontics: "Օրթոդոնտիա", cleaning: "Ատամների մաքրում", whitening: "Ատամների սպիտակեցում"
  };

  window.DA_CHAT_CONFIG = { intents: intents, ui: ui, serviceValues: serviceValues, services: SERVICES_ALL };
})();
