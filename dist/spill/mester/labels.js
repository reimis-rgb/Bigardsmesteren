import {operations,combErrors,unit} from './comb.js'
import { t } from "../i18n.js";
import {C} from './config.js'

export const months=['',t("january"),t("february"),t("march"),t("april"),t("may"),t("june"),t("july"),t("august"),t("september"),t("october"),t("november"),t("december")]
export const weather=[t("coldWet"),t("normal"),t("warmDry")]
export const blooms={rest:t("noBloom"),willow:t("willow"),fruit:t("fruitTrees"),raspberry:t("raspberryShort"),
  meadow:t("meadowFlowers"),clover:t("clover"),heather:t("wildHeather")}
export const names={...operations,physical:'Fysisk kontroll',
  hive:t("buyHive"),colony:t("buyColony"),box:t("super"),extractor:t("buyExtractor"),
  hire:t("hire"),check:t("inspect"),add:t("addSuper"),remove:t("removeSuper"),
  split:t("split"),daughter:t("daughter"),queen:t("replaceQueen"),health:t("healthCheck"),
  move:t("moveHeather"),harvest:t("harvest"),feed:t("feed"),support:t("support"),
  merge:t("merge"),merged:t("merged"),lost:t("winterLoss"),sale:t("saleAction"),packaging:t("packaging"),
  summer:t("summerHoney"),heather:t("heatherHoney"),direct:t("direct"),wholesale:t("wholesale")
}
const p=C.price
export const effects={
  hive:t("hiveEffect", C.frames),
  colony:t("colonyEffect"),
  box:t("superEffect", C.boxKg),
  extractor:t("extractorEffect"),
  hire:t("hireEffect", -C.time.hire),
  check:t("inspectEffect"),
  add:t("addEffect", C.boxKg),
  remove:t("removeEffect"),
  split:t("splitEffect", Math.round(C.splitShare*100), C.youngMonths),
  queen:t("queenEffect"),
  health:t("healthEffect"),
  move:t("moveEffect"),
  harvest:t("harvestEffect", p.rent),
  feed:t("feedEffect", C.feedKg),
  support:t("supportEffect", (C.supportGain/unit).toFixed(1).replace(".",",")),
  merge:t("mergeEffect")
}
export const errors={...combErrors,
  soldOut:'Utsolgt for denne måneden.',upgrade:'Velg en større eller raskere slynge.',oneMachine:'Velg én slynge om gangen.',
  invalid:'Ugyldig vare.',parts:'Du mangler deler.',noService:'Trenger ikke service.',
  unavailable:'Dette tilbudet er ikke tilgjengelig denne måneden.',reserved:'Allerede valgt denne måneden.',
  marketOnly:'Besøk birøkterne på markedet.',
  ended:t("ended"),select:t("selectColonies"),stock:t("wholeKg"),
  owned:t("owned"),empty:t("buyFirst"),living:t("living"),
  duplicate:t("duplicate"),pair:t("pair"),
  busy:t("busy"),boxes:t("needSupers"),
  full:t("maxSupers", C.maxBoxes),noBox:t("noSuper"),
  filled:t("harvestFirst"),strength:t("minStrength", C.splitMin/unit),
  newQueen:t("newQueen"),away:t("alreadyAway"),noHoney:t("noHoney"),
  strong:t("maxStrength", Math.floor(C.supportMax/unit)),location:t("samePlace"),
  cash:t("noCash"),hours:t("noHours")
}
export const concerns={food:t("lowFeed"),weak:t("weak"),disease:t("disease"),pressure:t("highVarroa"),
  swarm:t("swarmRisk"),harvest:t("ready"),space:t("lowSpace"),old:t("oldQueen"),cold:t("cold")}
export const events={chill:'Enkel vegg eller ledig plass kostet 1 kg ekstra fôr i kulden',mating:'Den uparede dronningen er nå paret',swarmed:t("swarmed"),checked:t("checked"),infection:t("infection"),
  cramped:t("cramped"),poorHeather:t("poorHeather"),away:t("away"),
  replaced:t("replaced"),young:t("young"),old:t("old"),
  disease:t("sick"),hungry:t("hungry"),winter:t("winter")}
export const rules=[
  ['Fysisk kontroll','Velg en kube og åpne lokket. Løft av skattekassene for å komme til yngelrommet. Trykk på en ramme for å løfte den, snu den og se etter dronningen. Velg Fullfør kontroll fra april til juli for å få kontrolleffekten. Hurtigkontroll gir samme effekt.'],
  ['Bier og pakkevegg','Styrken er antallet rammer dekket med bier i alle kassene. Under ti rammer følger en pakkevegg bifolket. Trykk på veggen for å utvide på forhånd eller bytte isolasjon. En isolert vegg går tilbake på lager ved ti rammer. Reserverammer hører til kuben. I kalde måneder går det ett kilo ekstra fôr med enkel vegg eller for mye plass.'],
  [t("freePlay"),t("goalText")],
  [t("planMonth"),t("planText", C.hours)],
  [t('warehouse'),t('warehouseRule')],
  [t('spinning'),t('roomRule')],
  [t('store'),t('storeRules')],
  ['Butikkene','Fjordvik har basisvarer. Fjellby har hele utvalget. Priser, tilbud og beholdning endres hver måned. Velg én ny slynge om gangen. Ved oppgradering trekkes innbytteverdien fra prisen.'],
  ['Utstyr og service','Se beholdning på lageret for å bygge kuber, montere rammer og utføre service. Verktøy brukes automatisk. Ved null bruk igjen faller tidsgevinsten bort, og du leier slynge til du tar service. Forbruksvarer trekkes fra lageret først. Du betaler vanlig pris for det som mangler.'],
  [t('market'),t('marketRule')],
  [t("seasons"),t("seasonText")],
  [t("sales"),t("saleText", p.rent, p.heather)],
  [t("winterReview"),t("winterText", Math.ceil(C.weak/unit), C.oldAge/12, C.winterFeed)],
  [t("total"),t("scoringText", C.resale*100, C.liveValue, C.stockValue)],
  [t("storage"),t("storageText")]
]
