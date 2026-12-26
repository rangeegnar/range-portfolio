// Existing screenshots from the project repositories. See SOURCES.md.
export const photos = {
  library: {
    src:'/images/01-library-overview.jpg', width:1451, height:876,
    zh:'知识库列表', en:'Knowledge bases',
  },
  timeline: {
    src:'/images/10-parse-timeline.jpg', width:1707, height:876,
    zh:'文档处理时间线', en:'Document processing timeline',
  },
  wiki: {
    src:'/images/15-wiki-graph-overview.jpg', width:1707, height:876,
    zh:'Wiki 页面引用关系图', en:'Links between wiki pages',
  },
  retrieval: {
    src:'/images/18-chat-retrieval.jpg', width:1451, height:876,
    zh:'对话检索与来源引用', en:'Retrieval and citations in chat',
  },
  flowchart: {
    src:'/images/gateway-sse.png', width:1140, height:660,
    zh:'从网关到客户端的 SSE 调用链', en:'SSE call flow from gateway to client',
  },
} as const
export type Photo = keyof typeof photos

const suite: Photo[] = ['library','timeline','wiki','retrieval']
const skills: Photo[] = ['flowchart']
export const group = (id: Photo) => id === 'flowchart' ? skills : suite

export function nextPhoto(id: Photo, step: -1 | 1) {
  const album = group(id)
  return album[(album.indexOf(id) + step + album.length) % album.length]
}
