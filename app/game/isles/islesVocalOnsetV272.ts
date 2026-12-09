import type {IslesHunterPresentationFrameV269} from "./islesHunterPresentationV269";
import type {IslesVocalEventV270} from "./islesVocalProtocolV270";

export interface IslesVocalPresentationClientV272 {
  sendPresentation(frame:IslesHunterPresentationFrameV269):boolean;
  sendVocal(event:IslesVocalEventV270):boolean;
}

/** A new audible onset needs the current pose before the separate voice stream.
 * Transport pacing is unchanged: a refused paced send may mean the previous
 * pose is still fresh. Stops must not depend on sampling or publishing a pose.
 * Nothing is queued here across pause, appearance changes or reconnection. */
export function publishIslesVocalOnsetV272(
  client:IslesVocalPresentationClientV272|null|undefined,
  frame:()=>IslesHunterPresentationFrameV269,
  event:IslesVocalEventV270,
):boolean {
  if(!client)return false;
  if(event.action==="start")client.sendPresentation(frame());
  return client.sendVocal(event);
}
