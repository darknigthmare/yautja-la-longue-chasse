import { fieldGlyphsV208 } from "./fieldGlyphsV208";
import { HOMEWORLD_DISTRICTS } from "./systems/homeworldCity";
import { homeworldBuildingDoorwayV64 } from "./systems/homeworldGeometryV64";
import { homeworldInteriorForPointV64 } from "./systems/homeworldInteriorsV64";
import { homeworldStreetContactV100 } from "./systems/homeworldStreetContactsV100";
import { HOMEWORLD_BUILDINGS_V77, HOMEWORLD_DISTRICTS_V77, HOMEWORLD_WORLD_V77, type HomeworldLevelV77 } from "./systems/homeworldWorldV77";
import { YOUTH_CITY_ROUTES_V172, type YouthCityErrandV172 } from "./systems/youthCityErrandV172";
import { YOUTH_CITY_HEARTH_M003 } from "./systems/youthCityPlacesM003";
import styles from "./HomeworldCity.module.css";

function exteriorDoor(buildingId: string) {
  const building = HOMEWORLD_BUILDINGS_V77.find(candidate => candidate.id === buildingId)!;
  return { levelId: building.levelId, point: homeworldBuildingDoorwayV64(building).approach };
}

const handler = homeworldStreetContactV100("urban-v84:kennel-return")!;
export const cityWaymarksM003 = [
  { stop: "kennel", glyph: "kennel", place: "Chenil", levelId: handler.levelId, point: handler.path[0] },
  { stop: "memory-service", glyph: "archives", place: "Archives", ...exteriorDoor(homeworldInteriorForPointV64("memory-service")!.buildingId) },
  { stop: "training-service", glyph: "hearth", place: "Foyer", ...exteriorDoor(YOUTH_CITY_HEARTH_M003) },
] as const;

export function cityWaymarkStatusM003(errand: YouthCityErrandV172, stop: typeof cityWaymarksM003[number]["stop"]) {
  if (!YOUTH_CITY_ROUTES_V172[errand.route].slice(0, errand.reached).some(reached => reached === stop)) return null;
  if (stop === "training-service") return errand.hearthM003 ? "Visité" : "Indiqué par l’instructeur";
  return "Repéré";
}

interface Props {
  levelId: HomeworldLevelV77;
  districtName?: string;
  visitedDistrictIds: readonly string[];
  actor: { x: number; y: number };
  errand?: YouthCityErrandV172;
}

const percentX = (worldX: number) => worldX / HOMEWORLD_WORLD_V77.width * 100 + "%";
const percentY = (worldY: number) => worldY / HOMEWORLD_WORLD_V77.height * 100 + "%";

export default function HomeworldLocalMapM003({ levelId, districtName, visitedDistrictIds, actor, errand }: Props) {
  const places = errand ? cityWaymarksM003.filter(mark => mark.levelId === levelId)
    .map(mark => ({ ...mark, status: cityWaymarkStatusM003(errand, mark.stop) })).filter(mark => mark.status) : [];
  const descriptions = places.map(mark => mark.place + " · " + mark.status).join(", ");
  const label = "Plan de la cité : " + visitedDistrictIds.length + (visitedDistrictIds.length === 1 ? " quartier visité sur " : " quartiers visités sur ") + HOMEWORLD_DISTRICTS.length +
    ". Position : " + (districtName ?? "liaison") + "." + (descriptions ? " Repères à cet étage : " + descriptions + "." : "");
  return <div className={styles.minimap} role="img" aria-label={label}>
    {HOMEWORLD_DISTRICTS_V77.filter(district => district.levelId === levelId).map(district =>
      <i key={district.id} className={styles.mapDistrict} data-visited={visitedDistrictIds.includes(district.id)}
        style={{ left: percentX(district.x), top: percentY(district.y), width: percentX(district.width), height: percentY(district.height) }} />)}
    {places.map(mark => <img key={mark.stop} alt="" src={fieldGlyphsV208[mark.glyph]} width={16} height={16}
      className={styles.mapCivicLandmark} title={mark.place + " · " + mark.status} data-m003-map-place={mark.stop}
      style={{ left: percentX(mark.point.x), top: percentY(mark.point.y) }} />)}
    <i className={styles.mapActor} style={{ left: percentX(actor.x), top: percentY(actor.y) }} />
  </div>;
}
