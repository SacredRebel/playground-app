// Playground's account plugged into the character kit.
import type {ReactNode} from 'react';
import {HumanAvatarProvider as KitProvider} from '../character/HumanAvatarContext';
import {useIdentity} from './IdentityContext';
export {useHumanAvatar} from '../character/HumanAvatarContext';
export function HumanAvatarProvider({children}:{children:ReactNode}){
 const {session}=useIdentity();
 return <KitProvider ownerId={session?.user.id??null}>{children}</KitProvider>
}
