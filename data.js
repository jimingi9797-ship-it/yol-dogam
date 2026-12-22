// yol 도감 — 분류 체계 · 필터 메타데이터
// 6대 대분류와 83개 세부 분류. 실시간 DB 조회는 GBIF Backbone(종) / Paleobiology Database(고생물) / 위키백과·위키데이터를 사용한다.
window.YOL_META = {
  backbone: 'd7dddbf4-2cf0-4f39-9b2a-bb099caae36c',

  categories: [
    {
      id: 'paleo', emoji: '🦖', ko: '고생물',
      subs: [
        { id: 'dinosaur', ko: '공룡', pbdb: 'Dinosauria', q: 'Dinosauria', note: '비조류 공룡 목록입니다 — 조류는 공룡의 현존 분기군입니다.' },
        { id: 'pterosaur', ko: '익룡', pbdb: 'Pterosauria', q: 'Pterosauria' },
        { id: 'ichthyosaur', ko: '어룡', pbdb: 'Ichthyosauria', q: 'Ichthyosauria' },
        { id: 'plesiosaur', ko: '수장룡', pbdb: 'Plesiosauria', q: 'Plesiosauria' },
        { id: 'mosasaur', ko: '모사사우루스류', pbdb: 'Mosasauridae', q: 'Mosasauridae' },
        { id: 'synapsid', ko: '단궁류', pbdb: 'Synapsida', q: 'Synapsida' },
        { id: 'sauropsid', ko: '수궁류', pbdb: 'Sauropsida', q: 'Sauropsida' },
        { id: 'ancient_croc', ko: '고대 악어류', pbdb: 'Crocodylomorpha', q: 'Crocodylomorpha' },
        { id: 'ancient_amphibian', ko: '고대 양서류', pbdb: 'Temnospondyli', q: 'Temnospondyli' },
        { id: 'ancient_bird', ko: '고대 조류', pbdb: 'Archaeopteryx', q: 'Archaeopteryx' },
        { id: 'ancient_mammal', ko: '고대 포유류', q: 'Megaloceros' },
        { id: 'ancient_human', ko: '고대 인류', pbdb: 'Homo', q: 'Homo' },
        { id: 'placoderm', ko: '판피어류', pbdb: 'Placodermi', q: 'Placodermi' },
        { id: 'trilobite', ko: '삼엽충', pbdb: 'Trilobita', q: 'Trilobita' },
        { id: 'ammonite', ko: '암모나이트', pbdb: 'Ammonoidea', q: 'Ammonoidea' },
        { id: 'belemnite', ko: '벨렘나이트', pbdb: 'Belemnitida', q: 'Belemnitida' },
        { id: 'sea_scorpion', ko: '바다전갈', pbdb: 'Eurypterida', q: 'Eurypterida' },
        { id: 'anomalocarid', ko: '아노말로카리스류', pbdb: 'Anomalocaris', q: 'Anomalocaris' },
        { id: 'ediacaran', ko: '에디아카라 생물군', pbdb: 'Dickinsonia', q: 'Dickinsonia' },
        { id: 'ice_age', ko: '빙하기 동물', pbdb: 'Mammuthus', q: 'Mammuthus' }
      ]
    },
    {
      id: 'animal', emoji: '🐅', ko: '현생 동물',
      subs: [
        { id: 'mammal', ko: '포유류', gbifKey: 359 },
        { id: 'bird', ko: '조류', gbifKey: 212 },
        { id: 'reptile', ko: '파충류', gbifKey: 11592253, note: 'GBIF의 유린목(Squamata) 기준 도마뱀·뱀.' },
        { id: 'amphibian', ko: '양서류', gbifKey: 131 },
        { id: 'fish', ko: '어류', pbdb: 'Actinopterygii', q: 'Actinopterygii' },
        { id: 'shark', ko: '상어류', gbifKey: 121, note: 'GBIF 연골어강(Elasmobranchii) 기준.' },
        { id: 'ray', ko: '가오리류', gbifKey: 8214029 },
        { id: 'whale', ko: '고래류', gbifKey: 733 },
        { id: 'marsupial', ko: '유대류', gbifKey: 1452 },
        { id: 'primate', ko: '영장류', gbifKey: 798 },
        { id: 'rodent', ko: '설치류', gbifKey: 1459 },
        { id: 'bat', ko: '박쥐류', gbifKey: 734 }
      ]
    },
    {
      id: 'invertebrate', emoji: '🦋', ko: '무척추동물',
      subs: [
        { id: 'insect', ko: '곤충류', gbifKey: 216 },
        { id: 'spider', ko: '거미류', gbifKey: 1496 },
        { id: 'scorpion', ko: '전갈류', gbifKey: 872 },
        { id: 'crustacean', ko: '갑각류', gbifKey: 229 },
        { id: 'centipede', ko: '지네류', gbifKey: 360 },
        { id: 'millipede', ko: '노래기류', gbifKey: 361 },
        { id: 'mollusk', ko: '연체동물', gbifKey: 52 },
        { id: 'cephalopod', ko: '두족류', gbifKey: 136 },
        { id: 'jellyfish', ko: '해파리류', gbifKey: 352 },
        { id: 'coral', ko: '산호류', gbifKey: 206 },
        { id: 'sponge', ko: '해면동물', gbifKey: 105 },
        { id: 'echinoderm', ko: '극피동물', gbifKey: 50 },
        { id: 'tardigrade', ko: '완보동물(물곰)', gbifKey: 14 },
        { id: 'rotifer', ko: '윤형동물', gbifKey: 91 },
        { id: 'nematode', ko: '선형동물', gbifKey: 5967481 },
        { id: 'annelid', ko: '환형동물', gbifKey: 42 },
        { id: 'flatworm', ko: '편형동물', gbifKey: 108 }
      ]
    },
    {
      id: 'plant', emoji: '🌱', ko: '식물',
      subs: [
        { id: 'ancient_plant', ko: '고대 식물', pbdb: 'Cooksonia', q: 'Cooksonia' },
        { id: 'angiosperm', ko: '속씨식물', gbifKey: 220 },
        { id: 'gymnosperm', ko: '겉씨식물', gbifKey: 194, note: 'GBIF 소나무강(Pinopsida) 기준.' },
        { id: 'fern', ko: '양치식물', gbifKey: 7228684 },
        { id: 'moss', ko: '이끼류', gbifKey: 35 },
        { id: 'carnivorous_plant', ko: '식충식물', gbifKey: 3190711, note: 'GBIF 쥐방울덩굴속(Nepenthes) 기준.' },
        { id: 'succulent', ko: '다육식물', q: 'Aloe' },
        { id: 'aquatic_plant', ko: '수생식물', gbifKey: 2882411, note: 'GBIF 수련속(Nymphaea) 기준.' },
        { id: 'parasitic_plant', ko: '기생식물', gbifKey: 8124408 },
        { id: 'cycad', ko: '소철류', gbifKey: 228 },
        { id: 'conifer', ko: '침엽수', gbifKey: 194 }
      ]
    },
    {
      id: 'fungi', emoji: '🍄', ko: '균류',
      subs: [
        { id: 'mushroom', ko: '버섯', gbifKey: 1499 },
        { id: 'mold', ko: '곰팡이', gbifKey: 7635114 },
        { id: 'yeast', ko: '효모', gbifKey: 2518181 },
        { id: 'parasitic_fungus', ko: '기생균', gbifKey: 2513349 },
        { id: 'cordyceps', ko: '동충하초', gbifKey: 2560546 },
        { id: 'lichen', ko: '지의류(공생체)', gbifKey: 180 }
      ]
    },
    {
      id: 'microbe', emoji: '🦠', ko: '미생물 및 비세포성 존재',
      subs: [
        { id: 'bacteria', ko: '세균', gbifKey: 3 },
        { id: 'archaea', ko: '고세균', gbifKey: 2 },
        { id: 'cyanobacteria', ko: '남세균', gbifKey: 68 },
        { id: 'protist', ko: '원생생물', gbifKey: 7 },
        { id: 'amoeba', ko: '아메바', q: 'Amoeba proteus' },
        { id: 'paramecium', ko: '짚신벌레', gbifKey: 3237260 },
        { id: 'euglena', ko: '유글레나', q: 'Euglena' },
        { id: 'diatom', ko: '규조류', gbifKey: 7947184 },
        { id: 'dinoflagellate', ko: '와편모조류', gbifKey: 9049014 },
        { id: 'green_algae', ko: '녹조류', gbifKey: 36 },
        { id: 'red_algae', ko: '홍조류', gbifKey: 106 },
        { id: 'brown_algae', ko: '갈조류', gbifKey: 7073593 },
        { id: 'virus', ko: '바이러스', gbifKey: 8 },
        { id: 'bacteriophage', ko: '박테리오파지', gbifKey: 10794457 },
        { id: 'giant_virus', ko: '거대 바이러스', gbifKey: 10484128 },
        { id: 'viroid', ko: '바이로이드', q: 'viroid' },
        { id: 'prion', ko: '프리온', q: 'prion' }
      ]
    }
  ],

  periods: [
    { id: 'precambrian', ko: '선캄브리아' },
    { id: 'paleozoic', ko: '고생대' },
    { id: 'triassic', ko: '트라이아스기' },
    { id: 'jurassic', ko: '쥐라기' },
    { id: 'cretaceous', ko: '백악기' },
    { id: 'paleogene', ko: '팔레오기' },
    { id: 'neogene', ko: '네오기' },
    { id: 'pleistocene', ko: '플라이스토세' },
    { id: 'holocene', ko: '홀로세/현재' }
  ],

  statuses: [
    { id: 'extinct', ko: '멸종' },
    { id: 'extant', ko: '현존' },
    { id: 'unknown', ko: '확인중' }
  ],

  quickSearches: ['티라노사우루스', '사람', '사자', '물곰', '대장균', '바이러스', '삼엽충', '암모나이트'],

  // 한국어 일반명 → 세부 분류(학명 해석 실패 시 해당 분류 실시간 탐색으로 연결)
  termMap: {
    '바이러스': 'virus', '세균': 'bacteria', '박테리아': 'bacteria', '균': 'fungi',
    '곰팡이': 'mold', '버섯': 'mushroom', '물곰': 'tardigrade', '공룡': 'dinosaur',
    '익룡': 'pterosaur', '삼엽충': 'trilobite', '암모나이트': 'ammonite', '상어': 'shark',
    '고래': 'whale', '새': 'bird', '조류': 'bird', '곤충': 'insect', '식물': 'angiosperm',
    '동물': 'mammal', '포유류': 'mammal', '파충류': 'reptile', '양서류': 'amphibian',
    '거미': 'spider', '전갈': 'scorpion', '게': 'crustacean', '문어': 'cephalopod',
    '오징어': 'cephalopod', '해파리': 'jellyfish', '산호': 'coral', '불가사리': 'echinoderm',
    '은행나무': 'gymnosperm', '꽃': 'angiosperm', '효모': 'yeast', '아메바': 'amoeba',
    '규조류': 'diatom', '녹조류': 'green_algae', '홍조류': 'red_algae', '갈조류': 'brown_algae'
  },

  // PBDB 절(stage) 이름 → [필터키, 시대명, 전기/중기/후기]
  stageInfo: {
    'Ediacaran': ['precambrian', '에디아카라기', ''], 'Tonian': ['precambrian', '토니아기', ''],
    'Orosirian': ['precambrian', '오로시리아기', ''], 'Paleoarchean': ['precambrian', '시생누대', ''],
    'Fortunian': ['paleozoic', '캄브리아기', '전기'], 'Stage 2': ['paleozoic', '캄브리아기', '전기'],
    'Stage 3': ['paleozoic', '캄브리아기', '전기'], 'Guzhangian': ['paleozoic', '캄브리아기', '중기'],
    'Paibian': ['paleozoic', '캄브리아기', '후기'], 'Tremadocian': ['paleozoic', '오르도비스기', '전기'],
    'Dapingian': ['paleozoic', '오르도비스기', '전기'], 'Sandbian': ['paleozoic', '오르도비스기', '후기'],
    'Hirnantian': ['paleozoic', '오르도비스기', '후기'], 'Rhuddanian': ['paleozoic', '실루리아기', '전기'],
    'Sheinwoodian': ['paleozoic', '실루리아기', '중기'], 'Gorstian': ['paleozoic', '실루리아기', '후기'],
    'Lochkovian': ['paleozoic', '데본기', '전기'], 'Pragian': ['paleozoic', '데본기', '전기'],
    'Eifelian': ['paleozoic', '데본기', '중기'], 'Givetian': ['paleozoic', '데본기', '중기'],
    'Frasnian': ['paleozoic', '데본기', '후기'], 'Famennian': ['paleozoic', '데본기', '후기'],
    'Visean': ['paleozoic', '석탄기', '전기'], 'Moscovian': ['paleozoic', '석탄기', '후기'],
    'Asselian': ['paleozoic', '페름기', '전기'], 'Roadian': ['paleozoic', '페름기', '중기'],
    'Wuchiapingian': ['paleozoic', '페름기', '후기'], 'Changhsingian': ['paleozoic', '페름기', '후기'],
    'Induan': ['triassic', '트라이아스기', '전기'], 'Carnian': ['triassic', '트라이아스기', '후기'],
    'Norian': ['triassic', '트라이아스기', '후기'], 'Oxfordian': ['jurassic', '쥐라기', '후기'],
    'Tithonian': ['jurassic', '쥐라기', '후기'], 'Berriasian': ['cretaceous', '백악기', '전기'],
    'Valanginian': ['cretaceous', '백악기', '전기'], 'Hauterivian': ['cretaceous', '백악기', '전기'],
    'Barremian': ['cretaceous', '백악기', '전기'], 'Aptian': ['cretaceous', '백악기', '전기'],
    'Albian': ['cretaceous', '백악기', '전기'], 'Cenomanian': ['cretaceous', '백악기', '후기'],
    'Turonian': ['cretaceous', '백악기', '후기'], 'Coniacian': ['cretaceous', '백악기', '후기'],
    'Santonian': ['cretaceous', '백악기', '후기'], 'Campanian': ['cretaceous', '백악기', '후기'],
    'Maastrichtian': ['cretaceous', '백악기', '후기'], 'Danian': ['paleogene', '팔레오세', '전기'],
    'Thanetian': ['paleogene', '팔레오세', '후기'], 'Ypresian': ['paleogene', '에오세', '전기'],
    'Lutetian': ['paleogene', '에오세', '중기'], 'Priabonian': ['paleogene', '에오세', '후기'],
    'Aquitanian': ['neogene', '마이오세', '전기'], 'Langhian': ['neogene', '마이오세', '중기'],
    'Tortonian': ['neogene', '마이오세', '후기'], 'Messinian': ['neogene', '마이오세', '후기'],
    'Zanclean': ['neogene', '플라이오세', '전기'], 'Piacenzian': ['neogene', '플라이오세', '후기'],
    'Gelasian': ['pleistocene', '플라이스토세', '전기'], 'Calabrian': ['pleistocene', '플라이스토세', '전기'],
    'Chibanian': ['pleistocene', '플라이스토세', '중기'], 'Late Pleistocene': ['pleistocene', '플라이스토세', '후기'],
    'Holocene': ['holocene', '홀로세/현재', '']
  },

  // 분류학 용어 한국어 표기 (실시간 DB 결과의 분류 줄 · 설명 보강용)
  taxonKo: {
    Animalia: '동물계', Plantae: '식물계', Fungi: '균계', Bacteria: '세균계', Archaea: '고세균계',
    Viruses: '바이러스계', Protozoa: '원생동물계', Chromista: '크로미스타계', Viridiplantae: '녹색식물아계',
    Chordata: '척삭동물문', Arthropoda: '절지동물문', Mollusca: '연체동물문', Cnidaria: '자포동물문',
    Echinodermata: '극피동물문', Nematoda: '선형동물문', Annelida: '환형동물문', Platyhelminthes: '편형동물문',
    Porifera: '해면동물문', Tardigrada: '완보동물문', Rotifera: '윤형동물문', Bryophyta: '선태식물문',
    Tracheophyta: '관다발식물문', Rhodophyta: '홍조식물문', Chlorophyta: '녹조식물문', Ochrophyta: '황조식물문',
    Cyanobacteria: '남세균문', Ascomycota: '자낭균문', Basidiomycota: '담자균문', Proteobacteria: '프로테오박테리아문',
    Firmicutes: '피르미쿠테스문', Actinobacteria: '방선균문', Bacteroidetes: '의간균문', Euglenozoa: '유글레나생물문',
    Amoebozoa: '아메바문', Ciliophora: '섬모충문', Myzozoa: '점액포자충문', Nucleocytoviricota: '핵질대형바이러스문',
    Pisuviricota: '피수바이러스문', Duplornaviricota: '이중RNA바이러스문', Caudoviricetes: '꼬리바이러스강',
    Mammalia: '포유강', Aves: '조강', Squamata: '유린강', Amphibia: '양서강', Actinopterygii: '조기강',
    Elasmobranchii: '연골어강', Insecta: '곤충강', Arachnida: '거미강', Malacostraca: '연갑강',
    Gastropoda: '복족강', Bivalvia: '이매패강', Cephalopoda: '두족강', Anthozoa: '산호충강',
    Scyphozoa: '해파리강', Asteroidea: '불가사리강', Magnoliopsida: '목련강', Liliopsida: '백합강',
    Pinopsida: '소나무강', Cycadopsida: '소철강', Ginkgoopsida: '은행나무강', Polypodiopsida: '고사리강',
    Bacillariophyceae: '규조강', Dinophyceae: '와편모조류강', Phaeophyceae: '갈조강', Bangiophyceae: '김파래강',
    Florideophyceae: '홍조강', Agaricomycetes: '주름버섯강', Sordariomycetes: '동충하초강', Eurotiomycetes: '유로티움강',
    Lecanoromycetes: '레카노라강', Gammaproteobacteria: '감마프로테오박테리아강', Hydrozoa: '히드로충강',
    Polychaeta: '다모강', Clitellata: '환대강', Oligochaeta: '지렁이아강', Chromadorea: '크로마도레아강',
    Primates: '영장목', Carnivora: '식육목', Cetacea: '고래목', Rodentia: '설치류목', Chiroptera: '박쥐목',
    Diprotodontia: '캥거루목', SquamataOrder: '유린목', Crocodilia: '악어목', Testudines: '거북목',
    Passeriformes: '참새목', Accipitriformes: '매목', Sphenisciformes: '펭귄목', Salmoniformes: '연어목',
    Cypriniformes: '잉어목', Perciformes: '농어목', Lamniformes: '악상어목', Carcharhiniformes: '흉상어목',
    Myliobatiformes: '매가오리목', Coleoptera: '딱정벌레목', Hymenoptera: '벌목', Lepidoptera: '나비목',
    Diptera: '파리목', Araneae: '거미목', Scorpiones: '전갈목', Decapoda: '십각목', Sepiida: '갑오징어목',
    Agaricales: '주름버섯목', Hypocreales: '육좌균목', Eurotiales: '유로티움목', Saccharomycetales: '효모목',
    Rosales: '장미목', Asterales: '국화목', Poales: '벼목', Fabales: '콩목', Pinales: '소나무목',
    Hominidae: '사람과', Felidae: '고양이과', Canidae: '개과', Elephantidae: '코끼리과', Macropodidae: '캥거루과',
    Phascolarctidae: '코알라과', Varanidae: '왕도마뱀과', Ambystomatidae: '도롱뇽과', Latimeriidae: '실러캔스과',
    Lamnidae: '악상어과', Mobulidae: '쥐가오리과', Balaenopteridae: '수염고래과', Delphinidae: '돌고래과',
    Apidae: '꿀벌과', Nymphalidae: '네발나비과', Theraphosidae: '짐승빛거미과', Scorpionidae: '전갈과',
    Lithodidae: '왕게과', Scolopendridae: '왕지네과', Tridacnidae: '대왕조개과', Architeuthidae: '대왕오징어과',
    Octopodidae: '문어과', Ulmaridae: '보름달물해파리과', Asteriidae: '불가사리과', Hypsibiidae: '완보동물과',
    Caenorhabditis: '예쁜꼬마선충속', Lumbricidae: '지렁이과', Dugesiidae: '플라나리아과', Ginkgoaceae: '은행나무과',
    Cupressaceae: '측백나무과', Pinaceae: '소나무과', Dionaeaceae: '파리지옥과', Asphodelaceae: '알로에과',
    Nelumbonaceae: '연꽃과', Rafflesiaceae: '라플레시아과', Cycadaceae: '소철과', Pteridaceae: '고사리과',
    Helianthus: '해바라기속', Rosaceae: '장미과', Lentinulaceae: '낙엽버섯과', Amanitaceae: '광대버섯과',
    Aspergillaceae: '푸른곰팡이과', Saccharomycetaceae: '효모과', Ustilaginaceae: '깜부기균과',
    Ophiocordycipitaceae: '동충하초과', Parmeliaceae: '지의류과', Enterobacteriaceae: '장내세균과',
    Escherichia: '대장균속', Parameciidae: '짚신벌레과', Euglenaceae: '유글레나과', Homo: '사람속',
    Panthera: '표범속', Tyrannosaurus: '티라노사우루스속', Mammuthus: '매머드속', Smilodon: '스밀로돈속'
  }
};
