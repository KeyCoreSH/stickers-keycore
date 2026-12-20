"""Select a Corino animation from a trusted application event. No network calls."""
import argparse, json
from pathlib import Path
data=json.loads((Path(__file__).resolve().parents[1]/'references/animations.json').read_text(encoding='utf-8'))
events={a['event']:a for a in data}
for alias in ('voice.ended','session.cancelled','request.cancelled'):
    events[alias]=events['agent.ready']

def select(event,confirmed=False):
    item=events.get(event)
    if item is None:
        return {"event":event,"state":None,"reason":"unknown_event"}
    if item['confirmed'] and not confirmed:
        return {"event":event,"state":None,"reason":"confirmation_required"}
    return {"event":event,"state":item["id"],"hold":item["hold"],"confirmed":item["confirmed"],
            "link":"https://keycoresh.github.io/stickers-keycore/corino/#"+item["id"]}

if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('event',nargs='?')
    ap.add_argument('--confirmed',action='store_true')
    ap.add_argument('--list',action='store_true')
    args=ap.parse_args()
    if not args.event and not args.list:ap.error('Informe o evento ou use --list')
    print(json.dumps(data if args.list else select(args.event,args.confirmed),ensure_ascii=False,indent=2))
