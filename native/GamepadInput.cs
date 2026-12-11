// Original HEXAGONE background controller reader. MIT license, see ../LICENSE.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Threading;

public static class GamepadInput {
 [StructLayout(LayoutKind.Sequential)] public struct Pad {public ushort buttons;public byte leftTrigger,rightTrigger;public short lx,ly,rx,ry;}
 [StructLayout(LayoutKind.Sequential)] public struct State {public uint packet;public Pad pad;}
 [StructLayout(LayoutKind.Sequential)] public struct Joy {public uint size,flags,x,y,z,r,u,v,buttons,buttonNumber,pov,reserved1,reserved2;}
 [DllImport("xinput1_4.dll",EntryPoint="XInputGetState")] static extern uint GetState(uint index,out State state);
 [DllImport("winmm.dll")] static extern uint joyGetPosEx(uint index,ref Joy state);
 [DllImport("winmm.dll")] static extern uint joyGetNumDevs();
 static readonly int[] masks={0x1000,0x2000,0x4000,0x8000,0x100,0x200,0x20,0x10,0x40,0x80,1,2,4,8};
 static readonly string[] names={"A","B","X","Y","LB","RB","Back","Start","LS","RS","Up","Down","Left","Right"};
 static volatile bool stopping;
 public static List<string> Decode(Pad pad,bool leftHeld,bool rightHeld){
  var keys=new List<string>();for(int i=0;i<masks.Length;i++)if((pad.buttons&masks[i])!=0)keys.Add("Gamepad"+names[i]);
  if(pad.leftTrigger>=(leftHeld?90:130))keys.Add("GamepadLT");if(pad.rightTrigger>=(rightHeld?90:130))keys.Add("GamepadRT");return keys;
 }
 public static List<string> DecodeJoy(Joy joy){
  var keys=new List<string>();for(int i=0;i<32;i++)if((joy.buttons&(1u<<i))!=0)keys.Add("JoystickButton"+(i+1));
  uint p=joy.pov;if(p<36000){if(p>=31500||p<=4500)keys.Add("JoystickUp");if(p>=4500&&p<=13500)keys.Add("JoystickRight");if(p>=13500&&p<=22500)keys.Add("JoystickDown");if(p>=22500&&p<=31500)keys.Add("JoystickLeft");}return keys;
 }
 public static int Run(){
  new Thread(()=>{try{while(Console.In.ReadLine()!=null){}}catch{}finally{stopping=true;}}){IsBackground=true}.Start();
  var connected=new bool[20];var nextProbe=new long[20];var left=new bool[4];var right=new bool[4];var blocked=new HashSet<string>[20];
  string previous=null;long heartbeat=0,rescan=0;uint joys=0;var clock=Stopwatch.StartNew();
  try{while(!stopping){
   long now=clock.ElapsedMilliseconds;var keys=new List<string>();
   if(now>=rescan){joys=Math.Min(16u,joyGetNumDevs());rescan=now+1000;}
   // XInput comes first if Windows exposes the same controller twice.
   for(uint i=0;i<4;i++){
    if(!connected[i]&&now<nextProbe[i])continue;bool was=connected[i];State state;connected[i]=GetState(i,out state)==0;nextProbe[i]=now+1000;
    if(connected[i]){var pressed=Decode(state.pad,left[i],right[i]);left[i]=pressed.Contains("GamepadLT");right[i]=pressed.Contains("GamepadRT");keys.AddRange(Arm(pressed,was,ref blocked[i]));}else{left[i]=false;right[i]=false;}
   }
   for(uint i=0;i<joys;i++){
    uint slot=i+4;if(!connected[slot]&&now<nextProbe[slot])continue;
    bool was=connected[slot];Joy joy=new Joy{size=(uint)Marshal.SizeOf(typeof(Joy)),flags=0x40|0x80,pov=65535};connected[slot]=joyGetPosEx(i,ref joy)==0;nextProbe[slot]=now+1000;
    if(connected[slot])keys.AddRange(Arm(DecodeJoy(joy),was,ref blocked[slot]));
   }
   var unique=new List<string>();foreach(string key in keys)if(!unique.Contains(key))unique.Add(key);
   string frame="{\"keys\":["+String.Join(",",unique.ConvertAll(key=>"\""+key+"\"").ToArray())+"]}";
   if(frame!=previous||now>=heartbeat){Console.WriteLine(frame);Console.Out.Flush();previous=frame;heartbeat=now+1000;}
   Thread.Sleep(10);
  }return 0;}catch(Exception e){Console.Error.WriteLine(e.GetType().Name);return 1;}
 }
 static List<string> Arm(List<string> pressed,bool wasConnected,ref HashSet<string> blocked){
  if(!wasConnected||blocked==null)blocked=new HashSet<string>(pressed);else blocked.IntersectWith(pressed);
  var armed=new List<string>();foreach(string key in pressed)if(!blocked.Contains(key))armed.Add(key);return armed;
 }
}
