// Experimental scene slot 07 follows the existing main catalog after AI Code Review.
// Replace the title + link here; residents, rendering, and navigation do not own lesson data.
export const lesson07Course=Object.freeze({
 slot:'07',
 id:'new-mcp',
 title:'MCP: Build Rich-Context AI Apps with Anthropic',
 href:'https://www.deeplearning.ai/courses/mcp-build-rich-context-ai-apps-with-anthropic'
});
export const course7=lesson07Course;

// A native link deliberately opens a separate tab instead of leaving the live
// atlas. Opening/returning here is neither reading proof nor a completion signal.
export function bindLesson07Link(anchor,{course=lesson07Course,label='打开课程'}={}){
 if(anchor?.localName!=='a')throw new TypeError('Pass a native lesson link');
 const url=new URL(course.href);
 if(url.protocol!=='https:'||url.username||url.password)throw new TypeError('Use a public HTTPS lesson link');
 anchor.href=url.href;
 anchor.target='_blank';
 anchor.rel='noopener noreferrer';
 anchor.setAttribute('aria-label',`${label}：${course.title}（新标签页）`);
 return anchor;
}
