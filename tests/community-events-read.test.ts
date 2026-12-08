import {describe,expect,it} from 'vitest';
import {parseCommunityEvents} from '../src/lib/playground/community-events-read';
const event = {id:'11111111-1111-1111-1111-111111111111',title:'Fixture event',summary:'',status:'published',startsAt:'2026-12-10T08:00:00.123456Z',endsAt:'2026-12-10T09:00:00.000000Z',format:'online',locationLabel:'Online',url:null};
describe('B-12 event projection',()=>{
  it('distinguishes successful empty and valid published responses',()=>{
    expect(parseCommunityEvents([])).toEqual([]);
    expect(parseCommunityEvents([event])).toEqual([event]);
    expect(()=>parseCommunityEvents(null)).toThrow();
  });
  it('rejects unpublished rows and unauthorized detail links',()=>{
    expect(()=>parseCommunityEvents([{...event,status:'draft'}])).toThrow();
    expect(()=>parseCommunityEvents([{...event,url:'/events/example'}])).toThrow();
  });
  it('rejects private or unknown fields rather than displaying them',()=>{
    expect(()=>parseCommunityEvents([{...event,attendees:[]}])).toThrow();
    expect(()=>parseCommunityEvents([{...event,organizerEmail:'fixture'}])).toThrow();
  });
  it('validates real calendar dates and positive microsecond duration',()=>{
    expect(()=>parseCommunityEvents([{...event,startsAt:'2026-02-30T08:00:00.000000Z'}])).toThrow();
    expect(()=>parseCommunityEvents([{...event,endsAt:event.startsAt}])).toThrow();
    expect(parseCommunityEvents([{...event,endsAt:'2026-12-10T08:00:00.123457Z'}])).toHaveLength(1);
  });
  it('rejects duplicates, reversed order and oversized pages',()=>{
    const second={...event,id:'22222222-2222-2222-2222-222222222222'};
    expect(parseCommunityEvents([event,second])).toHaveLength(2);
    expect(()=>parseCommunityEvents([second,event])).toThrow();
    expect(()=>parseCommunityEvents([event,event])).toThrow();
    expect(()=>parseCommunityEvents(Array(21).fill(event))).toThrow();
  });
  it('enforces Unicode field limits and recognized formats',()=>{
    expect(parseCommunityEvents([{...event,title:'🌱'.repeat(140)}])).toHaveLength(1);
    expect(()=>parseCommunityEvents([{...event,title:'🌱'.repeat(141)}])).toThrow();
    expect(()=>parseCommunityEvents([{...event,format:'unknown'}])).toThrow();
  });
});
