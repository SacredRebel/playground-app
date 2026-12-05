// Inventory slots. Empty until the community ledger (B-08) grants items and B-09 saves them.
export const inventorySlots=[
 {id:'head',label:'Head',emoji:'👑'},
 {id:'body',label:'Outfit',emoji:'👘'},
 {id:'hands',label:'Hands',emoji:'🤲'},
 {id:'feet',label:'Feet',emoji:'👣'},
 {id:'companion',label:'Mount or companion',emoji:'🦌'},
 {id:'badge',label:'Badge',emoji:'🏵️'},
] as const;
export type SlotId=typeof inventorySlots[number]['id'];
export type Item={id:string;name:string;slot:SlotId;from:string};
