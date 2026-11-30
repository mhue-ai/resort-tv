import {test} from 'node:test';
import assert from 'node:assert/strict';
import {channelURL,rewritePlaylist} from './channel-relay.mjs';
test('relay only accepts the public Channel 4 path',()=>{
 for(const url of ['http://localhost/x','https://www.tikicow.com/live/booth/index.m3u8','https://evil.example/live/program/x','../private','https://www.tikicow.com/live/program/../../secret'])assert.throws(()=>channelURL(url));
 assert.equal(channelURL('video.m3u8?session=abc').pathname,'/live/program/video.m3u8');
});
test('rewrites child playlists, segments and initialization URIs preserving sessions',()=>{
 const source='#EXTM3U\n#EXT-X-MAP:URI="init.mp4?session=abc"\nvideo.m3u8?session=abc\nsegment.mp4\n';
 const result=rewritePlaylist(source,'https://www.tikicow.com/live/program/index.m3u8');
 assert.ok(result.includes('URI="/api/channel4?url='));assert.ok(result.includes('session%3Dabc'));assert.ok(result.includes('segment.mp4'));assert.equal(result.split('\n').length,5);
});
