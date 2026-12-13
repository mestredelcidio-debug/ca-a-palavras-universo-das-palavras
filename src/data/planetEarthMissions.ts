/**
 * Fase 2 — Planeta Terra.
 * 100 missões com seis palavras exclusivas em toda a fase.
 * A campanha espacial original (fases 1–256) permanece intacta.
 */
export interface PlanetEarthMission {
  id: number;
  level: number;
  title: string;
  area: string;
  words: string[];
}

export const PLANETA_TERRA_START_LEVEL = 257;
export const PLANETA_TERRA_END_LEVEL = 356;

export const PLANETA_TERRA_MISSIONS: PlanetEarthMission[] = [
  { id: 1, level: 257, title: "A face continental", area: "Continentes e supercontinentes", words: ["AFROEURÁSIA","EURÁSIA","AMÉRICA","ANTÁRTIDA","OCEANIA","ARQUIPÉLAGO"] },
  { id: 2, level: 258, title: "Massas continentais ancestrais", area: "Continentes e supercontinentes", words: ["PANGEIA","GONDWANA","LAURÁSIA","PANÓTIA","RODINIA","PANTALASSA"] },
  { id: 3, level: 259, title: "Regiões históricas da Eurásia", area: "Regiões geográficas", words: ["SIBÉRIA","ESCANDINÁVIA","BÁLCÃS","ANATÓLIA","CAUCASO","IBÉRIA"] },
  { id: 4, level: 260, title: "Penínsulas e passagens europeias", area: "Penínsulas, estreitos e regiões", words: ["APENINOS","BÓSFORO","DARDANELOS","JUTLÂNDIA","CÁLCIDA","ALPES"] },
  { id: 5, level: 261, title: "Grandes cordilheiras", area: "Cadeias montanhosas", words: ["ANDES","HIMALAIA","CÁRPATOS","PIRINEUS","ATLAS","URAL"] },
  { id: 6, level: 262, title: "Cadeias montanhosas mundiais", area: "Cadeias montanhosas", words: ["APALACHES","ROCHOSAS","CASCADES","SIERRA","DRAKENSBERG","EVEREST"] },
  { id: 7, level: 263, title: "Cumes de diferentes continentes", area: "Montanhas e picos", words: ["NANGA PARBAT","ACONCÁGUA","DENALI","KILIMANJARO","ELBRUS","MATTERHORN"] },
  { id: 8, level: 264, title: "Picos elevados do planeta", area: "Montanhas e picos", words: ["MONTBLANC","FUJI","ARARAT","OLIMPO","KOSCIUSZKO","LHOTSE"] },
  { id: 9, level: 265, title: "Grandes rios intercontinentais", area: "Hidrografia mundial", words: ["NILO","YANGTZÉ","MISSISSÍPI","GANGES","DANÚBIO","MEKONG"] },
  { id: 10, level: 266, title: "Rios de grandes civilizações", area: "Hidrografia mundial", words: ["VOLGA","CONGO","ZAMBEZE","ORINOCO","PARANÁ","EUFRATES"] },
  { id: 11, level: 267, title: "Rios setentrionais e austrais", area: "Hidrografia mundial", words: ["LENA","YENISSEI","RIO OB","IRTYSH","MURRAY","MACKENZIE"] },
  { id: 12, level: 268, title: "Rios da América do Norte e Europa", area: "Hidrografia mundial", words: ["COLORADO","COLUMBIA","SÃOLOURENÇO","SASKATCHEWAN","RHÔNE","RIO PÓ"] },
  { id: 13, level: 269, title: "Rios europeus", area: "Hidrografia mundial", words: ["TEJO","GUADALQUIVIR","ELBA","ODER","VÍSTULA","DNIÉPER"] },
  { id: 14, level: 270, title: "Rios africanos e europeus", area: "Hidrografia mundial", words: ["DON","TANA","JUBA","LIMPOPO","ORANGE","SENEGAL"] },
  { id: 15, level: 271, title: "Rios e lagos de diferentes continentes", area: "Rios e lagos mundiais", words: ["NÍGER","TITICACA","BAIKAL","TANGANICA","MALAWI","CHAD"] },
  { id: 16, level: 272, title: "Grandes lagos setentrionais", area: "Grandes lagos", words: ["SUPERIOR","HURON","MICHIGAN","ERIE","ONTÁRIO","LADOGA"] },
  { id: 17, level: 273, title: "Lagos europeus e asiáticos", area: "Lagos do mundo", words: ["GENEBRA","CONSTANÇA","BALATON","ARAL","ISSYK","VAN"] },
  { id: 18, level: 274, title: "Lagos glaciais e tectônicos", area: "Lagos do mundo", words: ["BODENSEE","OHRID","PRESPA","MARACAIBO","NICARÁGUA","WINNIPEG"] },
  { id: 19, level: 275, title: "Lagos africanos e reservatórios", area: "Lagos e reservatórios", words: ["KARIBA","NASER","TURKANA","ALBERT","EDUARDO","KIVU"] },
  { id: 20, level: 276, title: "Desertos famosos do planeta", area: "Desertos do mundo", words: ["GOBI","KALAHARI","NAMIBE","ATACAMA","SONORA","MOJAVE"] },
  { id: 21, level: 277, title: "Desertos da Ásia e Américas", area: "Desertos do mundo", words: ["THAR","TAKLAMAKAN","KARAKUM","KYZYLKUM","RUBALKHALI","PATAGÔNIA"] },
  { id: 22, level: 278, title: "Paisagens e planícies da América do Sul", area: "Planaltos e planícies", words: ["PUNA","ALTIPLANO","PAMPA","LLANOS","CERRADO","PANTANAL"] },
  { id: 23, level: 279, title: "Biomas e regiões das Américas", area: "Regiões geográficas", words: ["CAATINGA","CHACO","MATAATLÂNTICA","YUKON","ALASCA","LABRADOR"] },
  { id: 24, level: 280, title: "Territórios do Canadá e Atlântico Norte", area: "Regiões polares e insulares", words: ["QUEBEC","MANITOBA","NUNAVUTE","GROENLÂNDIA","ICELÂNDIA","FAROE"] },
  { id: 25, level: 281, title: "Ilhas e territórios insulares oceânicos", area: "Ilhas e territórios insulares", words: ["SVALBARD","JANMAYEN","TASMÂNIA","NOVA ZELÂNDIA","FIJI","SAMOA"] },
  { id: 26, level: 282, title: "Pequenos Estados insulares do Pacífico", area: "Ilhas e territórios insulares", words: ["TONGA","VANUATU","PALAU","NAURU","KIRIBATI","TUVALU"] },
  { id: 27, level: 283, title: "Ilhas tropicais", area: "Ilhas e arquipélagos", words: ["MALDIVAS","SEYCHELLES","MAURÍCIO","COMORES","MADAGASCAR","ZANZIBAR"] },
  { id: 28, level: 284, title: "Grandes ilhas do Sudeste Asiático", area: "Ilhas e arquipélagos", words: ["JAVA","SUMATRA","BORNEU","SULAWESI","LUZON","MINDANAO"] },
  { id: 29, level: 285, title: "Ilhas japonesas e do Pacífico Norte", area: "Ilhas e arquipélagos", words: ["HOKKAIDO","HONSHU","SHIKOKU","KYUSHU","OKINAWA","SAKHALIN"] },
  { id: 30, level: 286, title: "Ilhas do Mediterrâneo", area: "Ilhas e arquipélagos", words: ["CRETA","SICÍLIA","SARDENHA","CÓRSEGA","CHIPRE","RODES"] },
  { id: 31, level: 287, title: "Arquipélagos do Atlântico e Mediterrâneo", area: "Arquipélagos", words: ["BALEARES","CANÁRIAS","AÇORES","MADEIRA","CABO VERDE","BERMUDAS"] },
  { id: 32, level: 288, title: "Arquipélagos do Pacífico", area: "Arquipélagos", words: ["ALEUTAS","KURILAS","RYUKYU","MARIANAS","CAROLINAS","MARSHALL"] },
  { id: 33, level: 289, title: "Baías, enseadas e fiordes", area: "Geomorfologia costeira", words: ["BAÍA","ENSEADA","ESTREITO","GARGANTA","FIORDE","LAGUNA"] },
  { id: 34, level: 290, title: "Elementos de uma bacia hidrográfica", area: "Hidrografia", words: ["VÁRZEA","AFLUENTE","TRIBUTÁRIO","FOZ","BACIA","DIVISOR"] },
  { id: 35, level: 291, title: "Águas subterrâneas e quedas-d’água", area: "Hidrografia", words: ["AQUÍFERO","LENÇOL","MANANCIAL","OLHO D'ÁGUA","CORREDEIRA","CATARATA"] },
  { id: 36, level: 292, title: "Áreas úmidas e dunas", area: "Áreas úmidas e costeiras", words: ["REMANSO","ALAGADO","BREJO","RESTINGA","MANGUEZAL","DUNA"] },
  { id: 37, level: 293, title: "Escarpas e estruturas geológicas", area: "Geomorfologia e geologia", words: ["PROMONTÓRIO","PENHASCO","ESCARPA","CUESTA","DOBRAMENTO","GRABEN"] },
  { id: 38, level: 294, title: "Estruturas do relevo submarino", area: "Relevo submarino", words: ["HORST","RIFT","FOSSA","DORSAL","SUBDUCÇÃO","OBDUCÇÃO"] },
  { id: 39, level: 295, title: "Movimentos tectônicos e sismos", area: "Tectônica e sismologia", words: ["OROGÊNESE","SISMÓGRAFO","EPICENTRO","HIPOCENTRO","MAGNITUDE","INTENSIDADE"] },
  { id: 40, level: 296, title: "Limites e descontinuidades internas", area: "Estrutura interna da Terra", words: ["FALHAMENTO","TECTÔNICA","ENDOSFERA","DESCONTINUIDADE","MOHO","GUTENBERG"] },
  { id: 41, level: 297, title: "Rochas e descontinuidades geológicas", area: "Rochas e geologia", words: ["LEHMAN","PERIDOTITO","ANDESITO","RIÓLITO","GABRO","DIORITO"] },
  { id: 42, level: 298, title: "Tipos de rochas cristalinas", area: "Rochas e geologia", words: ["GRANODIORITO","PÓRFIRO","PEGMATITO","MIGMATITO","ARDÓSIA","FILITO"] },
  { id: 43, level: 299, title: "Rochas sedimentares e metamórficas", area: "Rochas sedimentares", words: ["QUARTZITO","BRECHA","CONGLOMERADO","FOLHELHO","SILTITO","ARGILITO"] },
  { id: 44, level: 300, title: "Materiais de alteração e argilas", area: "Minerais e materiais geológicos", words: ["EVAPORITO","LATERITA","BAUXITA","CAULIM","BENTONITA","DOLOMITO"] },
  { id: 45, level: 301, title: "Minerais evaporíticos e industriais", area: "Minerais", words: ["ANIDRITA","HALITA","GIPSITA","FLUORITA","APATITA","OLIVINA"] },
  { id: 46, level: 302, title: "Minerais formadores das rochas", area: "Minerais", words: ["PIROXÊNIO","ANFIBÓLIO","BIOTITA","MUSCOVITA","FELDSPATO","PLAGIOCLÁSIO"] },
  { id: 47, level: 303, title: "Minerais e variedades gemológicas", area: "Gemas e minerais", words: ["ORTOCLÁSIO","CALCEDÔNIA","JASPE","OPALA","TOPÁZIO","GRANADA"] },
  { id: 48, level: 304, title: "Gemas e minerais raros", area: "Gemas e minerais", words: ["TURMALINA","BERILO","ESMERALDA","ALEXANDRITA","ESPINÉLIO","ZIRCÃO"] },
  { id: 49, level: 305, title: "Minérios metálicos", area: "Recursos minerais", words: ["CIRCONITA","CASSITERITA","HEMATITA","MAGNETITA","CALCOPIRITA","GALENA"] },
  { id: 50, level: 306, title: "Minerais de minério", area: "Recursos minerais", words: ["ESFALERITA","MOLIBDENITA","CINÁBRIO","PIRROTITA","ARSENOPIRITA","BORNITA"] },
  { id: 51, level: 307, title: "Ciências e cronologia da Terra", area: "Geociências", words: ["GEOCRONOLOGIA","ESTRATIGRAFIA","SEDIMENTOLOGIA","PETROLOGIA","MINERALOGIA","PALEONTOLOGIA"] },
  { id: 52, level: 308, title: "Disciplinas das geociências", area: "Geociências", words: ["PALEOGEOGRAFIA","GEOMORFOLOGIA","PEDOLOGIA","HIDROGEOLOGIA","GEODÉSIA","CARTOGRAFIA"] },
  { id: 53, level: 309, title: "Elementos de mapas", area: "Cartografia", words: ["PLANISFÉRIO","MAPAÍNDICE","LEGENDA","PROJEÇÃO","MERIDIANO","LATITUDE"] },
  { id: 54, level: 310, title: "Projeções e medidas cartográficas", area: "Cartografia", words: ["LONGITUDE","ALTIMETRIA","BATIMETRIA","ISÓBATA","ISÓPACA","ISÓBARA"] },
  { id: 55, level: 311, title: "Medição e representação do relevo", area: "Cartografia e geodésia", words: ["ISOTERMA","ISOIETA","HIPSOMETRIA","COORDENADA","GEORREFERÊNCIA","DATUM"] },
  { id: 56, level: 312, title: "Geodesia e posicionamento", area: "Geodésia e posicionamento", words: ["ELIPSOIDE","GEOIDE","GPS","GNSS","UTM","FUSO"] },
  { id: 57, level: 313, title: "Linhas e referências globais", area: "Coordenadas geográficas", words: ["HEMISFÉRIO","TRÓPICO","CÍRCULOPOLAR","EQUADOR","MERIDIANODEGREENWICH","ANTIMERIDIANO"] },
  { id: 58, level: 314, title: "Energia e processos atmosféricos", area: "Climatologia", words: ["ALBEDO","INSOLAÇÃO","IRRADIAÇÃO","EVAPOTRANSPIRAÇÃO","CONDENSAÇÃO","SUBLIMAÇÃO"] },
  { id: 59, level: 315, title: "Circulação e precipitação atmosférica", area: "Meteorologia", words: ["ADVEÇÃO","CONVECÇÃO","PRECIPITAÇÃO","PLUVIOMETRIA","ANEMÔMETRO","BARÔMETRO"] },
  { id: 60, level: 316, title: "Instrumentos e variáveis meteorológicas", area: "Meteorologia", words: ["HIGRÔMETRO","TERMÔMETRO","UMIDADE","PRESSÃOATMOSFÉRICA","VENTOALÍSIO","CICLOGÊNESE"] },
  { id: 61, level: 317, title: "Fenômenos meteorológicos extremos", area: "Meteorologia", words: ["ANTICICLONE","FURACÃO","TORNADO","TROMBA","SQUALL","ZCIT"] },
  { id: 62, level: 318, title: "Frentes e massas de ar", area: "Meteorologia", words: ["FRENTEFRIA","FRENTEQUENTE","MASSAPOLAR","MASSATROPICAL","JETSTREAM","CORIOLIS"] },
  { id: 63, level: 319, title: "Oscilações climáticas globais", area: "Climatologia", words: ["INVERSÃOTÉRMICA","ELNIÑO","LANIÑA","ENOS","OSCILAÇÃO","TELECONEXÃO"] },
  { id: 64, level: 320, title: "Escalas e características climáticas", area: "Climatologia", words: ["MICROCLIMA","MESOCLIMA","MACROCLIMA","ARIDEZ","UMBRÓFILO","SEMIÁRIDO"] },
  { id: 65, level: 321, title: "Tipos climáticos regionais", area: "Climatologia", words: ["SUBTROPICAL","TEMPERADO","MEDITERRÂNEO","CONTINENTAL","OCEÂNICO","TROPICAL"] },
  { id: 66, level: 322, title: "Climas frios e solos permanentemente congelados", area: "Climatologia e criosfera", words: ["MONÇÔNICO","ESTEPÁRIO","DESÉRTICO","SUBPOLAR","PERMAFROST","TALIK"] },
  { id: 67, level: 323, title: "Gelo marinho e geleiras", area: "Criosfera", words: ["BANQUISA","ICEBERG","MANTOGLACIAL","GELEIRADEVALE","GELEIRACONTINENTAL","MORENA"] },
  { id: 68, level: 324, title: "Formas de relevo glacial", area: "Glaciologia", words: ["ESKERS","DRUMLINS","KAME","CIRCOGLACIAL","ARÊTE","HORN"] },
  { id: 69, level: 325, title: "Processos de formação glacial", area: "Glaciologia", words: ["FIRN","ABLAÇÃO","ACUMULAÇÃO","CRIOCONITA","NUNATAK","POLÍNIA"] },
  { id: 70, level: 326, title: "Elementos do relevo e depósitos", area: "Geomorfologia", words: ["GELOMARINHO","GELOTERRESTRE","TERRAÇO","TALUDE","VERTENTE","INTERFLÚVIO"] },
  { id: 71, level: 327, title: "Depósitos e formas fluviais", area: "Geomorfologia fluvial", words: ["COLÚVIO","ALÚVIO","PEDIMENTO","LEQUEALUVIAL","CONESDEDEJEÇÃO","TALVEGUE"] },
  { id: 72, level: 328, title: "Erosão e paisagens cársticas", area: "Geomorfologia cárstica", words: ["RAVINA","VOÇOROCA","BADLANDS","CÁRSTICO","DOLINA","UVALA"] },
  { id: 73, level: 329, title: "Formas subterrâneas cársticas", area: "Geomorfologia cárstica", words: ["POLJÉ","LAPIÁS","ESTALACTITE","ESTALAGMITE","SUMIDOURO","RESSURGÊNCIA"] },
  { id: 74, level: 330, title: "Cavernas e estruturas naturais", area: "Geomorfologia cárstica", words: ["ESPELEOTEMA","SIFÃO","CONDUTO","ARCONATURAL","PONTENATURAL","CHAMINÉ"] },
  { id: 75, level: 331, title: "Relevos residuais e fundos oceânicos", area: "Geomorfologia", words: ["MONADNOCK","INSELBERG","BUTTE","MESA","MORROTESTEMUNHO","PLANÍCIEABISSAL"] },
  { id: 76, level: 332, title: "Relevo submarino e margens continentais", area: "Geomorfologia submarina", words: ["TALUDECONTINENTAL","PLATAFORMACONTINENTAL","SOPÉCONTINENTAL","CANHÃO","FOSSAOCEÂNICA","ARCOILHÉU"] },
  { id: 77, level: 333, title: "Ilhas vulcânicas e recifes", area: "Geomorfologia costeira", words: ["ILHAVULCÂNICA","ATOL","RECIFEDEBARREIRA","LAGOAATOL","MARDECORAL","PLATAFORMADEGELO"] },
  { id: 78, level: 334, title: "Litoral e formas costeiras", area: "Geomorfologia costeira", words: ["LÍNGUAGLACIAL","COSTA","LITORAL","ORLA","CORDÃOLITORÂNEO","TÔMBOLO"] },
  { id: 79, level: 335, title: "Dunas e dinâmica costeira", area: "Geomorfologia costeira", words: ["DUNAMÓVEL","DUNAFIXA","RESSACA","ARREBENTAÇÃO","ONDULAÇÃO","CORRENTELITORÂNEA"] },
  { id: 80, level: 336, title: "Transformações do litoral", area: "Geomorfologia costeira", words: ["DERIVALITORÂNEA","ABRASÃO","ACRÉSCIMO","RECUO","SALINA","APICUM"] },
  { id: 81, level: 337, title: "Áreas úmidas e cursos d’água brasileiros", area: "Hidrografia brasileira", words: ["ALAGADIÇO","CHARCO","TURFEIRA","NASCEDOURO","CÓRREGO","RIBEIRÃO"] },
  { id: 82, level: 338, title: "Nomes regionais de cursos d’água", area: "Hidrografia brasileira", words: ["IGARAPÉ","FURO","PARANÁ-MIRIM","IGARAPÉ-AÇU","ARROIO","SANGA"] },
  { id: 83, level: 339, title: "Barragens e reservatórios", area: "Gestão de recursos hídricos", words: ["SANGRADOURO","BARRAGEM","REPRESA","AÇUDE","RESERVATÓRIO","ECLUSAGEM"] },
  { id: 84, level: 340, title: "Intervenções nos sistemas hídricos", area: "Gestão de recursos hídricos", words: ["CANALIZAÇÃO","TRANSPOSIÇÃO","IRRIGAÇÃO","DRENAGEM","ENXURRADA","ENCHENTE"] },
  { id: 85, level: 341, title: "Impactos e qualidade da água", area: "Qualidade da água", words: ["INUNDAÇÃO","ASSOREAMENTO","EUTROFIZAÇÃO","SALINIZAÇÃO","INTRUSÃO","CONTAMINAÇÃO"] },
  { id: 86, level: 342, title: "Aquíferos e unidades hidrogeológicas brasileiras", area: "Hidrogeologia brasileira", words: ["TURBIDEZ","CONDUTIVIDADE","AQUÍFEROGUARANI","ALTERDOCHÃO","URUCUIA","FREÁTICO"] },
  { id: 87, level: 343, title: "Serras e chapadas do Brasil", area: "Relevo brasileiro", words: ["SERRAGERAL","CHAPADADIAMANTINA","SERRADOMAR","SERRADAMANTIQUEIRA","SERRADOSÓRGÃOS","SERRADOESPINHAÇO"] },
  { id: 88, level: 344, title: "Picos e montanhas brasileiras", area: "Relevo brasileiro", words: ["SERRADACANASTRA","PICODANEBLINA","PICODABANDEIRA","MONTERORAIMA","PICO31DEMARÇO","PEDRADAMINA"] },
  { id: 89, level: 345, title: "Picos e rios brasileiros", area: "Geografia física do Brasil", words: ["PICODASAGULHASNEGRAS","RIOTOCANTINS","RIOXINGU","RIOTAPAJÓS","RIOMADEIRA","RIOPURUS"] },
  { id: 90, level: 346, title: "Rios brasileiros", area: "Hidrografia brasileira", words: ["RIOJURUÁ","RIOBRANCO","RIOJAVARI","RIOTROMBETAS","RIOPARNAÍBA","RIOJEQUITINHONHA"] },
  { id: 91, level: 347, title: "Rios e bacias hidrográficas brasileiras", area: "Hidrografia brasileira", words: ["RIODOCE","RIOPARAÍBADOSUL","RIOTIETÊ","RIOIGUAÇU","RIOURUGUAI","RIOARAGUAIA"] },
  { id: 92, level: 348, title: "Bacias e ilhas brasileiras", area: "Geografia física do Brasil", words: ["RIOPARAGUAI","BACIAAMAZÔNICA","BACIADOPARANÁ","BACIADOSÃOFRANCISCO","BACIADOTOCANTINS","BACIADOURUGUAI"] },
  { id: 93, level: 349, title: "Paisagens costeiras e cânions do Brasil", area: "Geografia física do Brasil", words: ["BACIADOPARNAÍBA","ILHADOMARAJÓ","ILHADEITAMARACÁ","ILHAGRANDE","ILHABELA","FERNANDODENORONHA"] },
  { id: 94, level: 350, title: "Paisagens e unidades geográficas brasileiras", area: "Geografia física do Brasil", words: ["ABROLHOS","LENÇÓISMARANHENSES","JALAPÃO","PANTANALMATOGROSSENSE","DELTADOPARNAÍBA","CÂNIONDOITAIMBEZINHO"] },
  { id: 95, level: 351, title: "Cânions, chapadas, serras e vales", area: "Biomas e vegetação", words: ["CÂNIONFORTALEZA","CHAPADADOSVEADEIROS","CHAPADADOARARIPE","CHAPADADASMESAS","SERRADACAPIVARA","VALEDORIBEIRA"] },
  { id: 96, level: 352, title: "Biomas e formações vegetais", area: "Biomas e vegetação", words: ["VALEDOPARAÍBA","AMAZÔNIA","MATADEARAUCÁRIA","MATADOSCOCAIS","CAMPOSSULINOS","FLORESTAOMBRÓFILA"] },
  { id: 97, level: 353, title: "Formações vegetais e paisagens brasileiras", area: "Biomas e vegetação", words: ["FLORESTAESTACIONAL","TERRAFIRME","VÁRZEAAMAZÔNICA","CAMPINARANA","COCAL","CARRASCO"] },
  { id: 98, level: 354, title: "Cidades brasileiras de diferentes regiões", area: "Geografia urbana do Brasil", words: ["MONTESCLAROS","CUIABÁ","MANAUS","BELÉM","MACAPÁ","BOAVISTA"] },
  { id: 99, level: 355, title: "Cidades do Norte e Nordeste", area: "Geografia urbana do Brasil", words: ["PORTOVELHO","PALMAS","TERESINA","SÃOLUÍS","NATAL","JOÃOPESSOA"] },
  { id: 100, level: 356, title: "Cidades do Nordeste e Centro-Oeste", area: "Geografia urbana do Brasil", words: ["MACEIÓ","ARACAJU","SALVADOR","BRASÍLIA","GOIÂNIA","CAMPOGRANDE"] }
];

export function getPlanetEarthMissionByLevel(level: number): PlanetEarthMission | undefined {
  const mission = PLANETA_TERRA_MISSIONS[level - PLANETA_TERRA_START_LEVEL];
  return mission?.level === level ? mission : undefined;
}
