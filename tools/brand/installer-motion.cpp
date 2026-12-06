// Serein installer-only native painter. No application/audio state or network access.
// Build: i686-w64-mingw32-g++ -std=c++17 -O2 -shared -static-libgcc -static-libstdc++ ...
#define UNICODE
#define _UNICODE
#define WINVER 0x0601
#define _WIN32_WINNT 0x0601
#include <windows.h>
#include <windowsx.h>
#include <commctrl.h>
#include <mmsystem.h>
#include <gdiplus.h>
#include <cmath>
#include <new>
using namespace Gdiplus;
static HWND panel, shell, page;
static HWND cards[3];
static Image *background, *logo;
static ULONG_PTR gdipToken;
static HDC bufferDC, backgroundDC; static HBITMAP bufferBitmap, oldBitmap, backgroundBitmap, oldBackground;
static int bufferW, bufferH;
static UINT_PTR timerId;
static bool periodActive, animate;
static LARGE_INTEGER frequency, origin;
static double revealStart;
// The controls stay stationary and accessible. Only a cached page image moves.
static HWND revealWindow;
static HDC revealDC, revealFrameDC;
static HBITMAP revealBitmap, oldRevealBitmap, revealFrameBitmap, oldRevealFrameBitmap;
static int revealW, revealH;
static bool revealClassReady;
static const wchar_t REVEAL_CLASS[]=L"SereinInstallerCachedReveal.v1";
static LRESULT CALLBACK pageProc(HWND,UINT,WPARAM,LPARAM,UINT_PTR,DWORD_PTR);
static void endReveal();
static const UINT_PTR TIMER=0x5352;
static double now(){LARGE_INTEGER q; QueryPerformanceCounter(&q);return double(q.QuadPart-origin.QuadPart)/frequency.QuadPart;}
static void releaseBuffer(){if(bufferDC){SelectObject(bufferDC,oldBitmap);DeleteObject(bufferBitmap);DeleteDC(bufferDC);}if(backgroundDC){SelectObject(backgroundDC,oldBackground);DeleteObject(backgroundBitmap);DeleteDC(backgroundDC);}backgroundDC=nullptr;backgroundBitmap=nullptr;oldBackground=nullptr;bufferDC=nullptr;bufferBitmap=nullptr;oldBitmap=nullptr;bufferW=bufferH=0;}
static void endReveal(){
 HWND oldPage=page;page=nullptr;
 if(oldPage&&IsWindow(oldPage))RemoveWindowSubclass(oldPage,pageProc,4);
 if(revealWindow&&IsWindow(revealWindow))DestroyWindow(revealWindow);
 revealWindow=nullptr;
 if(revealDC){SelectObject(revealDC,oldRevealBitmap);DeleteObject(revealBitmap);DeleteDC(revealDC);}
 if(revealFrameDC){SelectObject(revealFrameDC,oldRevealFrameBitmap);DeleteObject(revealFrameBitmap);DeleteDC(revealFrameDC);}
 revealFrameDC=nullptr;revealFrameBitmap=nullptr;oldRevealFrameBitmap=nullptr;
 revealDC=nullptr;revealBitmap=nullptr;oldRevealBitmap=nullptr;revealW=revealH=0;revealStart=0;
}
static void suspend(){if(timerId&&panel)KillTimer(panel,timerId);timerId=0;if(periodActive)timeEndPeriod(1);periodActive=false;}
static void resume(){if(!animate||timerId||!panel)return;periodActive=timeBeginPeriod(1)==TIMERR_NOERROR;timerId=SetTimer(panel,TIMER,16,nullptr);if(!timerId){suspend();animate=false;endReveal();}}
static void stop(){suspend();animate=false;endReveal();}
static LRESULT CALLBACK pageProc(HWND hwnd,UINT msg,WPARAM wp,LPARAM lp,UINT_PTR,DWORD_PTR){
 // A quick Next/Back, resize, or input must not leave a stale overlay behind.
 if(page==hwnd&&(msg==WM_NCDESTROY||msg==WM_SIZE||msg==WM_COMMAND))endReveal();
 return DefSubclassProc(hwnd,msg,wp,lp);
}
static LRESULT CALLBACK revealProc(HWND hwnd,UINT msg,WPARAM wp,LPARAM lp){
 if(msg==WM_ERASEBKGND)return 1;
 if(msg==WM_NCHITTEST)return HTTRANSPARENT;
 if(msg==WM_PAINT){
  PAINTSTRUCT ps;HDC dc=BeginPaint(hwnd,&ps);
  if(revealDC&&revealFrameDC){
   // Start on the first displayed frame, after nsDialogs has finished page setup.
   const double time=now();if(revealStart==0)revealStart=time;
   double p=(time-revealStart)/.22;if(p<0)p=0;if(p>1)p=1;
   const double ease=1-std::pow(1-p,3);
   RECT bounds={0,0,revealW,revealH};
   SetDCBrushColor(revealFrameDC,RGB(250,250,248));FillRect(revealFrameDC,&bounds,(HBRUSH)GetStockObject(DC_BRUSH));
   const int dx=int(std::lround(12*(1-ease)));
   BLENDFUNCTION blend={AC_SRC_OVER,0,BYTE(std::lround(255*ease)),0};
   // One bounded cached-image blend. No child layouts, synchronous repaints or allocations.
   if(!AlphaBlend(revealFrameDC,dx,0,revealW,revealH,revealDC,0,0,revealW,revealH,blend))
    BitBlt(revealFrameDC,dx,0,revealW,revealH,revealDC,0,0,SRCCOPY);
   BitBlt(dc,0,0,revealW,revealH,revealFrameDC,0,0,SRCCOPY);
  }
  EndPaint(hwnd,&ps);return 0;
 }
 return DefWindowProcW(hwnd,msg,wp,lp);
}
static bool capturePage(HWND child){
 RECT r;GetClientRect(child,&r);revealW=r.right;revealH=r.bottom;
 if(revealW<=0||revealH<=0||revealW>4096||revealH>4096)return false;
 HDC dc=GetDC(child);if(!dc)return false;
 revealDC=CreateCompatibleDC(dc);revealBitmap=CreateCompatibleBitmap(dc,revealW,revealH);
 revealFrameDC=CreateCompatibleDC(dc);revealFrameBitmap=CreateCompatibleBitmap(dc,revealW,revealH);ReleaseDC(child,dc);
 if(!revealDC||!revealBitmap||!revealFrameDC||!revealFrameBitmap){
  if(revealBitmap){DeleteObject(revealBitmap);}
  if(revealDC){DeleteDC(revealDC);}
  if(revealFrameBitmap){DeleteObject(revealFrameBitmap);}
  if(revealFrameDC){DeleteDC(revealFrameDC);}
  revealDC=revealFrameDC=nullptr;revealBitmap=revealFrameBitmap=nullptr;return false;
 }
 oldRevealBitmap=(HBITMAP)SelectObject(revealDC,revealBitmap);
 oldRevealFrameBitmap=(HBITMAP)SelectObject(revealFrameDC,revealFrameBitmap);
 SetDCBrushColor(revealDC,RGB(250,250,248));FillRect(revealDC,&r,(HBRUSH)GetStockObject(DC_BRUSH));
 // Snapshot once, before the animation clock starts. Do not test parent visibility:
 // the next native page has been created but is not shown yet.
 SendMessageW(child,WM_PRINT,(WPARAM)revealDC,PRF_CLIENT|PRF_CHILDREN|PRF_ERASEBKGND);
 return true;
}
static LRESULT CALLBACK shellProc(HWND hwnd,UINT msg,WPARAM wp,LPARAM lp,UINT_PTR,DWORD_PTR){
 if(msg==WM_SIZE){if(wp==SIZE_MINIMIZED){suspend();endReveal();}else resume();}
 if(msg==WM_SHOWWINDOW){if(wp)resume();else{suspend();endReveal();}}
 if(msg==WM_SETTINGCHANGE){BOOL allowed=FALSE;if(!SystemParametersInfoW(SPI_GETCLIENTAREAANIMATION,0,&allowed,0)||!allowed){stop();if(panel)InvalidateRect(panel,nullptr,FALSE);}}
 if(msg==WM_NCDESTROY){stop();RemoveWindowSubclass(hwnd,shellProc,3);shell=nullptr;}
 return DefSubclassProc(hwnd,msg,wp,lp);
}
static void roundPath(GraphicsPath& p, float w, float h, float r){p.AddArc(0.f,0.f,r*2,r*2,180.f,90.f);p.AddArc(w-r*2,0.f,r*2,r*2,270.f,90.f);p.AddArc(w-r*2,h-r*2,r*2,r*2,0.f,90.f);p.AddArc(0.f,h-r*2,r*2,r*2,90.f,90.f);p.CloseFigure();}
static void paintPanel(HDC target){
 RECT rc;GetClientRect(panel,&rc);int w=rc.right,h=rc.bottom;if(w<=0||h<=0)return;
 if(!bufferDC||w!=bufferW||h!=bufferH){releaseBuffer();bufferDC=CreateCompatibleDC(target);bufferBitmap=CreateCompatibleBitmap(target,w,h);if(!bufferDC||!bufferBitmap){releaseBuffer();return;}oldBitmap=(HBITMAP)SelectObject(bufferDC,bufferBitmap);backgroundDC=CreateCompatibleDC(target);backgroundBitmap=CreateCompatibleBitmap(target,w,h);if(!backgroundDC||!backgroundBitmap){releaseBuffer();return;}oldBackground=(HBITMAP)SelectObject(backgroundDC,backgroundBitmap);{Graphics staticPaint(backgroundDC);staticPaint.Clear(Color(255,16,16,16));staticPaint.SetInterpolationMode(InterpolationModeHighQualityBicubic);staticPaint.DrawImage(background,RectF(0,0,float(w),float(h)));}bufferW=w;bufferH=h;}
 BitBlt(bufferDC,0,0,w,h,backgroundDC,0,0,SRCCOPY);
 {Graphics g(bufferDC);g.SetSmoothingMode(SmoothingModeAntiAlias);g.SetInterpolationMode(InterpolationModeHighQualityBicubic);g.SetPixelOffsetMode(PixelOffsetModeHighQuality);
 // Background was resampled once on resize, not on every frame.
 const double phase=animate?now()*6.283185307179586/4.0:0;
 float size=float(412*(1+.009*std::sin(phase))),sx=w/624.f,sy=h/1008.f;
 g.DrawImage(logo,RectF((312-size/2)*sx,(512-size/2)*sy,size*sx,size*sy));
 double a=(228+10*std::sin(phase))*3.141592653589793/180.;float x=float(298+370*std::cos(a))*sx,y=float(642+370*std::sin(a))*sy;SolidBrush point(Color(255,208,208,200));g.FillEllipse(&point,x-2.2f*sx,y-2.2f*sy,4.4f*sx,4.4f*sy);
 }BitBlt(target,0,0,w,h,bufferDC,0,0,SRCCOPY);
}
static LRESULT CALLBACK panelProc(HWND hwnd,UINT msg,WPARAM wp,LPARAM lp,UINT_PTR,DWORD_PTR){
 switch(msg){case WM_ERASEBKGND:return 1;
 case WM_PAINT:{PAINTSTRUCT ps;HDC dc=BeginPaint(hwnd,&ps);paintPanel(dc);EndPaint(hwnd,&ps);return 0;}
 case WM_PRINTCLIENT:paintPanel((HDC)wp);return 0;
 case WM_SIZE:releaseBuffer();InvalidateRect(hwnd,nullptr,FALSE);break;
 case WM_TIMER:if(wp==TIMER){
  // WM_TIMER coalesces: no queued frame backlog, elapsed time drives motion.
  if(IsIconic(shell)||!IsWindowVisible(shell))return 0;
  if(page&&IsWindow(page)){
   if(revealStart>0&&now()-revealStart>=.22)endReveal();
   else if(revealWindow)InvalidateRect(revealWindow,nullptr,FALSE);
  }
  InvalidateRect(hwnd,nullptr,FALSE);return 0;
 }break;
 case WM_NCDESTROY:stop();RemoveWindowSubclass(hwnd,panelProc,1);panel=nullptr;break;
 }return DefSubclassProc(hwnd,msg,wp,lp);
}
static void paintCard(HWND hwnd,HDC dst){
 RECT rc;GetClientRect(hwnd,&rc);const int w=rc.right,h=rc.bottom;if(w<=0||h<=0)return;
 HDC dc=CreateCompatibleDC(dst);HBITMAP bmp=CreateCompatibleBitmap(dst,w,h);if(!dc||!bmp){if(dc)DeleteDC(dc);if(bmp)DeleteObject(bmp);return;}HGDIOBJ old=SelectObject(dc,bmp);
 bool selected=SendMessageW(hwnd,BM_GETCHECK,0,0)==BST_CHECKED,focus=GetFocus()==hwnd,enabled=IsWindowEnabled(hwnd);POINT pt;GetCursorPos(&pt);ScreenToClient(hwnd,&pt);bool hover=PtInRect(&rc,pt);
 HDC screen=GetDC(hwnd);float scale=screen?GetDeviceCaps(screen,LOGPIXELSX)/96.f:1.f;if(screen)ReleaseDC(hwnd,screen);
 {Graphics g(dc);g.SetSmoothingMode(SmoothingModeAntiAlias);g.Clear(Color(255,250,250,248));GraphicsPath path;roundPath(path,float(w-1),float(h-1),7*scale);SolidBrush bg(selected?Color(255,229,229,224):hover?Color(255,234,234,229):Color(255,240,240,237));g.FillPath(&bg,&path);if(selected||hover){Pen border(Color(255,170,170,163),1);g.DrawPath(&border,&path);}
 float r=7*scale,x=22*scale,y=h/2.f;SolidBrush white(Color(255,255,255,255));g.FillEllipse(&white,x-r,y-r,2*r,2*r);Pen outline(Color(255,100,100,100),1*scale);g.DrawEllipse(&outline,x-r,y-r,2*r,2*r);if(selected){SolidBrush ink(Color(255,20,20,20));g.FillEllipse(&ink,x-r*.57f,y-r*.57f,r*1.14f,r*1.14f);}}
 // One HWND owns background, radio marker AND Unicode caption: no sibling overpainting.
 wchar_t text[256];GetWindowTextW(hwnd,text,256);HFONT font=(HFONT)SendMessageW(hwnd,WM_GETFONT,0,0);HGDIOBJ oldFont=font?SelectObject(dc,font):nullptr;SetBkMode(dc,TRANSPARENT);SetTextColor(dc,enabled?RGB(20,20,20):RGB(130,130,130));RECT tr={int(44*scale),0,w-int(12*scale),h};DrawTextW(dc,text,-1,&tr,DT_LEFT|DT_VCENTER|DT_SINGLELINE|DT_NOPREFIX);if(oldFont)SelectObject(dc,oldFont);
 if(focus&&!(SendMessageW(hwnd,WM_QUERYUISTATE,0,0)&UISF_HIDEFOCUS)){RECT fr={int(10*scale),int(7*scale),w-int(10*scale),h-int(7*scale)};DrawFocusRect(dc,&fr);}BitBlt(dst,0,0,w,h,dc,0,0,SRCCOPY);SelectObject(dc,old);DeleteObject(bmp);DeleteDC(dc);
}
static LRESULT CALLBACK cardProc(HWND hwnd,UINT msg,WPARAM wp,LPARAM lp,UINT_PTR,DWORD_PTR){
 switch(msg){case WM_ERASEBKGND:return 1;
 case WM_PAINT:{PAINTSTRUCT ps;HDC dc=BeginPaint(hwnd,&ps);paintCard(hwnd,dc);EndPaint(hwnd,&ps);return 0;}
 case WM_PRINTCLIENT:paintCard(hwnd,(HDC)wp);return 0;
 case WM_MOUSEMOVE:{TRACKMOUSEEVENT track={sizeof(track),TME_LEAVE,hwnd,0};TrackMouseEvent(&track);InvalidateRect(hwnd,nullptr,FALSE);break;}
 case WM_MOUSELEAVE:case WM_SETFOCUS:case WM_KILLFOCUS:case WM_ENABLE:case WM_UPDATEUISTATE:InvalidateRect(hwnd,nullptr,FALSE);break;
 case BM_SETCHECK:{LRESULT result=DefSubclassProc(hwnd,msg,wp,lp);InvalidateRect(hwnd,nullptr,FALSE);return result;}
 case WM_NCDESTROY:for(auto &card:cards)if(card==hwnd)card=nullptr;RemoveWindowSubclass(hwnd,cardProc,2);break;
 }return DefSubclassProc(hwnd,msg,wp,lp);
}
extern "C" __declspec(dllexport) int WINAPI Init(HWND image,HWND parent,const wchar_t* basePath,const wchar_t* logoPath){
 if(panel||!IsWindow(image))return 0;
 GdiplusStartupInput startup;if(GdiplusStartup(&gdipToken,&startup,nullptr)!=Ok)return 0;
 background=new Image(basePath);logo=new Image(logoPath);
 if(!background||!logo||background->GetLastStatus()!=Ok||logo->GetLastStatus()!=Ok){delete background;delete logo;background=logo=nullptr;GdiplusShutdown(gdipToken);gdipToken=0;return 0;}
 QueryPerformanceFrequency(&frequency);QueryPerformanceCounter(&origin);panel=image;shell=parent;
 if(!SetWindowSubclass(panel,panelProc,1,0)){panel=nullptr;delete background;delete logo;background=logo=nullptr;GdiplusShutdown(gdipToken);gdipToken=0;return 0;}
 if(!SetWindowSubclass(shell,shellProc,3,0)){RemoveWindowSubclass(panel,panelProc,1);panel=nullptr;delete background;delete logo;background=logo=nullptr;GdiplusShutdown(gdipToken);gdipToken=0;return 0;}
 // Decode and resize the static layers once before any page transition.
 HDC warm=GetDC(panel);if(warm){paintPanel(warm);ReleaseDC(panel,warm);}
 InvalidateRect(panel,nullptr,FALSE);return 1;
}
extern "C" __declspec(dllexport) int WINAPI Card(HWND hwnd){if(!gdipToken||!IsWindow(hwnd))return 0;int ok=SetWindowSubclass(hwnd,cardProc,2,0);if(ok){for(auto &card:cards)if(!card){card=hwnd;break;}}InvalidateRect(hwnd,nullptr,FALSE);return ok;}
extern "C" __declspec(dllexport) void WINAPI Reveal(HWND child,int enabled){
 stop();if(!IsWindow(child))return;
 BOOL allowed=FALSE;
 if(!panel||!enabled||!SystemParametersInfoW(SPI_GETCLIENTAREAANIMATION,0,&allowed,0)||!allowed){ShowWindow(child,SW_SHOW);return;}
 if(!revealClassReady){WNDCLASSW wc={};wc.lpfnWndProc=revealProc;wc.hInstance=GetModuleHandleW(nullptr);wc.lpszClassName=REVEAL_CLASS;revealClassReady=RegisterClassW(&wc)!=0;}
 if(!revealClassReady||!capturePage(child)){endReveal();ShowWindow(child,SW_SHOW);return;}
 page=child;
 if(!SetWindowSubclass(page,pageProc,4,0)){endReveal();ShowWindow(child,SW_SHOW);return;}
 revealWindow=CreateWindowExW(WS_EX_NOPARENTNOTIFY,REVEAL_CLASS,L"",WS_CHILD|WS_DISABLED,0,0,revealW,revealH,child,nullptr,GetModuleHandleW(nullptr),nullptr);
 if(!revealWindow){endReveal();ShowWindow(child,SW_SHOW);return;}
 ShowWindow(child,SW_SHOW);
 SetWindowPos(revealWindow,HWND_TOP,0,0,revealW,revealH,SWP_NOACTIVATE|SWP_SHOWWINDOW);
 // Cached sidebar/PNG decoding is already warm. No live control is moved per frame.
 animate=true;resume();
}
extern "C" __declspec(dllexport) void WINAPI Stop(){stop();if(panel)InvalidateRect(panel,nullptr,FALSE);}
extern "C" __declspec(dllexport) void WINAPI Shutdown(){stop();if(revealClassReady){UnregisterClassW(REVEAL_CLASS,GetModuleHandleW(nullptr));revealClassReady=false;}if(shell)RemoveWindowSubclass(shell,shellProc,3);shell=nullptr;for(auto &card:cards){if(card&&IsWindow(card))RemoveWindowSubclass(card,cardProc,2);card=nullptr;}if(panel)RemoveWindowSubclass(panel,panelProc,1);panel=nullptr;releaseBuffer();delete background;delete logo;background=logo=nullptr;if(gdipToken)GdiplusShutdown(gdipToken);gdipToken=0;}
