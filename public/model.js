// These field definitions drive both the local editor and server validation.
export const models={
 settings:['站点设置',{name:'站名',tagline:'副标题',headline:'首页英文标题',intro:'首页简介|area',author:'作者昵称',logo:'自定义站点标识（空白使用双圆）|image',avatar:'头像|image',portrait:'作者横幅|image',bio:'作者资料|area',since:'建站日期|date',accent:'主色|color',board:'留言板说明|area',boardImage:'留言背景|image',moderate:'新评论先审核|check'}],
 category:['分类',{name:'分类名称',slug:'路径名（小写字母或数字）',section:'所属栏目|word:阅读,photo:照片,say:箴言',description:'描述|area'}],
 post:['文章',{title:'标题',date:'发布时间|datetime-local',category:'所属分类|cat',tags:'标签（逗号分隔）',kind:'形式|aside:双栏,image:图文,gallery:相册,audio:音频,video:视频,quote:一言',cover:'封面|image',color:'标题区色调|color',summary:'摘要|area',body:'正文（## 标题，> 引语，空行分段）|area',gallery:'轮播图片|images',playlist:'音频列表（每行 曲名 / 演奏者 / 地址，用竖线分隔）|audio',video:'视频|video',weather:'天气',mood:'心情',camera:'相机',place:'地点',lat:'纬度',lon:'经度',pinned:'置顶|check',draft:'草稿|check'}],
 moment:['瞬间',{body:'动态|area',date:'发布时间|datetime-local',tags:'标签',mood:'心情',gallery:'图片|images',place:'地点',lat:'纬度',lon:'经度'}],
 comment:['评论留言',{target:'所属（文章或动态 ID，0 为众言）',parent:'回复的评论 ID（可空）',name:'昵称',email:'邮箱',url:'个人博客|url',body:'正文|area',date:'发表时间|datetime-local',featured:'走心评论|check',pending:'待审核|check'}],
 friend:['友链',{name:'站点名称',group:'分组',url:'站点地址|url',avatar:'头像|image',description:'简介|area',pending:'待审核|check'}],
 feed:['友链动态',{friend:'来自|friend',title:'标题',url:'文章链接|url',summary:'摘要|area',date:'时间|datetime-local'}],
 record:['影音书游',{title:'标题',kind:'类型|Movie,Music,Book,Game',genre:'类别（多个用逗号分隔）',date:'标记日期|date',rating:'评分（0 到 10）',status:'状态|想看,在看,看过',cover:'封面|image',body:'短评|area',url:'链接|url'}],
 page:['独立页面',{title:'标题',slug:'路径（如 think/domain）',date:'更新日期|date',cover:'封面|image',body:'正文（## 标题、### 小标题、- 列表，单行 --- 分页）|area'}]
}
export const required={
 settings:['name','author','since','accent'],category:['name','slug','section'],post:['title','date','category','kind','color'],moment:['body','date'],comment:['target','name','body','date'],friend:['name','group','url'],feed:['friend','title','url','date'],page:['title','slug','date'],record:['title','kind','status']
}
export const sections={word:'阅读',photo:'照片',say:'箴言'}
export const kinds={quote:'一言',aside:'双栏',image:'图文',gallery:'相册',audio:'音频',video:'视频'}
export const split=s=>(s||'').split(/[,，\n]/).map(s=>s.trim()).filter(Boolean)
export const esc=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]))

// Adapt only the original example records when opening an older local database.
// The stored values are untouched until an editor explicitly saves a record.
export function displayRecord(r){
 if(r.type==='page'&&r.id===43&&r.rev===1&&r.slug==='think/domain'&&r.body==='## 云间来信\n山的那边有一片云，云的那边还有一个人，在等一封迟到的信。'){
   return {...r,body:domainStory}
 }
 if(r.type==='page'&&r.rev===1&&r.slug==='think/logos'&&r.body==='## 两个圆\n一个是正在升起的太阳，另一个是尚未隐去的月亮。重合的那一小块，是写作的时间。'){
   return {...r,body:logoStory}
 }
 if(r.type!=='record'||r.rev!==1)return r
 const group=['Movie','Music','Book','Game'].indexOf(r.kind)
 const i=r.id-500-group*10
 if(group<0||i<0||i>=6||r.genre!==['日常','旅行','自然'][i%3]||r.cover!=='/img/'+((i+group)%9+1)+'.jpg')return r
 return {...r,genre:exampleGenres(r.kind,i)}
}

// The editable starter text describes this project's own SVG.
export const logoStory=`## 设计说明
### 两个圆角方块
- 画布宽 32，高 24
- 每一块宽 20，高 22，四角的半径为 8
- 左侧的色块从横坐标 1 开始，右侧从 11 开始
- 中间重合的部分恰好占一块的一半

### 云朵和信纸
先画好一张信纸，再把它的四个角一点点磨圆。等到它像一朵云的时候，把它向右轻轻推开，露出后面藏着的另一封信。
首页最上方的小图形，就是从这两张纸开始的。

### 颜色
- 前景用珊瑚粉，色值为 #EE8A92
- 背景用杏橙，色值为 #F7B9A6
- 两层都保留透明度，让交叠处自然加深
试了几组颜色，最后留下了傍晚的这一组。亮底上像两片透光的花瓣，暗底上又有一点余晖的感觉。

### 留白
图形旁边是站名。横向排列的时候，在图和字之间留一点空隙，尽可能让四个字读起来像一句轻声的问候。
缩小到浏览器标签的尺寸时，只留下两片云。

## 从清晨到日落
左边的圆像正升起的太阳，右边的圆像尚未隐去的月亮。重合的那一小块，是写作的时间。
写完一封信，合上电脑，街灯已经亮了。希望下次你来到这里，仍然能从这个小小的标识认出这间屋子。`

export const recordGenres={
 Movie:'悬疑 惊悚 剧情 动作 科幻 冒险 犯罪 爱情 喜剧 动画 奇幻 歌舞 传记 灾难 历史 战争 古装 恐怖 家庭 运动 武侠 纪录片 同性 西部 短片'.split(' '),
 Music:['电子','摇滚','流行'],
 Game:['模拟','大型多人在线','角色扮演'],
 Book:[]
}
export function exampleGenres(kind,i){
 if(kind==='Movie')return ['悬疑,惊悚,剧情','动画,喜剧','历史,传记','动作,科幻,冒险','爱情,家庭','纪录片,短片'][i]
 if(kind==='Book')return ['散文','旅行','小说'][i%3]
 return recordGenres[kind][i%3]
}

const domainStory=`### CLOUD
## 云间来信
- 山的那边有一片云，云的那边还有一个人，在等一封迟到的信。
- “云间”是傍晚抬头，透过云的缝隙看见的一小块天空。
- 一篇文章写上日期，就像一封贴好了邮票的信。
- 给旧照片配上文字，记住当时的风向和天色。
- 不知道谁会读到，先把信放在这里。

### LETTERS
## 写给路过的你
- 读信时，可以从任意一天开始。翻开归档，按年和月寻找过去的故事。
- 偶尔来不及写完一篇长文，就拍一张照片，放在瞬间里。
- 有时信里只有一段声音。戴好耳机，可以听一场雨。
- 收到回信时，我会把想再读一次的话留在走心评论里。

### HOME
## 回来的路
- 点击页眉的两朵云，就能回到最初的那封信。
- 如果已经很久没来，可以打开右上角的面板看看新留言。`
