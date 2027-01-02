// The character card a world or map gets: with consent, the account's own card (server-built, owner-only);
// otherwise this device's card. One source, so the world, the map and every new-tab link carry the same body.
import {useHumanAvatar} from '../character';
import {characterCard} from '../character/card';
import {useHigherSelf} from './useHigherSelf';
import {usePortableCard} from './usePortableCard';

export function usePlayerCard(){
 const {body}=useHumanAvatar();const {value,loading,signedIn,accountCharacter}=useHigherSelf();
 const wantsAccountCard=signedIn&&accountCharacter.consent&&accountCharacter.state==='available';
 const accountCard=usePortableCard(!loading&&wantsAccountCard);
 return {ready:!loading&&(!wantsAccountCard||accountCard.done),fromAccount:accountCard.card!==null,card:accountCard.card??characterCard({body,look:value})};
}
