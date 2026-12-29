import {
  LION_SURVEY_MARKERS_V174 as signs,LION_SURVEY_WIDTH_V174 as columns,LION_SURVEY_DEPOSIT_V174 as camp,
  advanceLionSurveyV174 as advance,createLionSurveyV174,lionSurveyFloodedV174 as flooded,
  lionSurveyMarkerV174,lionSurveyCanObserveV174,type LionSurveyViewV174,
} from '../systems/earthLionSurveyV174';
import {createEarthFieldView,type EarthFieldCommand,type EarthFieldContract,type EarthFieldView} from '../systems/earthFieldContracts';

export const prideId='T-CT-01B';
export const pride:EarthFieldContract={
  id:prideId,title:'Crinière-Noire · La troupe',region:'Okavango',rank:'blooded',prerequisite:'T-CT-01A',
  briefing:'Lis les empreintes des lionnes, puis observe la troupe à distance. Le bras d’eau isole la plaine en six déplacements. Reviens par la levée.',
  lanes:['Levée','Plaine inondable','Chenal'],tiles:['.'.repeat(columns),'.'.repeat(columns),'#'.repeat(columns)],
  start:camp,exits:[camp],visorModes:['normal','analysis'],
  goals:signs.map(m=>({id:m.id,label:m.name,action:'Observer à distance',at:{x:m.x,lane:m.lane},mode:'analysis',report:m.detail})),
};

export function beginPride(window:'dusk'|'night'){
  const ready=advance(createLionSurveyV174(),{kind:'lion-window',window})!;
  return advance(ready,{kind:'lion-land'})!;
}

export function prideChart(lion:LionSurveyViewV174):EarthFieldContract{
  return flooded(lion)?{...pride,tiles:[pride.tiles[0],'..###..',pride.tiles[2]]}:pride;
}

/** Present the V174 survey as a walk. Observation order stays free, including after the ford closes. */
export function prideReading(lion:LionSurveyViewV174):EarthFieldView{
  const v=createEarthFieldView(pride);
  return {...v,x:lion.x,lane:lion.lane,turn:lion.steps,mode:lion.visor==='normal'?'normal':'analysis',
    completed:lion.readings,stage:lion.stage==='complete'?'archived':lion.readings.length===signs.length?'ready':'field',
    lastEvent:lion.readings.length===signs.length?'Troupe observée · Rejoignez la levée.':
      lionSurveyCanObserveV174(lion)?lionSurveyMarkerV174(lion)!.name:
      flooded(lion)?'Gué fermé · Prenez la levée.':'Gué ouvert · '+(6-lion.steps)+' déplacements avant la crue.'};
}

const compass={left:'west',right:'east',up:'north',down:'south'} as const;
export function walkPride(lion:LionSurveyViewV174,c:EarthFieldCommand){
  if(c.kind==='move')return advance(lion,{kind:'lion-move',direction:compass[c.direction]});
  if(c.kind==='extract')return advance(lion,{kind:'lion-extract'});
  if(c.kind==='interact'&&c.choice===undefined)return advance(lion,{kind:'lion-observe'});
  if(c.kind==='mode'&&((c.mode==='analysis'&&lion.visor==='normal')||(c.mode==='normal'&&lion.visor==='analyse')))
    return advance(lion,{kind:'lion-analyse'});
  return null;
}
