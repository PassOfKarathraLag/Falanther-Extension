import { say } from './narrator';
import { load } from './state';
if ((await load()).narrator) void say(document.querySelector('ol')!.innerText);
