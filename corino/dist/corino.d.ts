/// <reference types="@webgpu/types" />
import type {Group, OrthographicCamera, Scene, WebGLRenderer} from 'three';
export type State =
  | 'idle' | 'listening' | 'thinking' | 'speaking' | 'success' | 'error'
  | 'wave' | 'joy' | 'curious' | 'surprise' | 'hug' | 'sleep'
  | 'coding' | 'robot' | 'ai' | 'drone' | 'inspect' | 'support'
  | 'brainstorm' | 'solved' | 'turbo' | 'launch' | 'sprint' | 'prototype';
export type Quality = 'low' | 'medium' | 'high';
export const VERSION: string;
export const states: readonly State[];
export const PALETTE: Record<'rose'|'iris'|'middle'|'sky'|'ice'|'slash'|'left'|'right'|'footL'|'footR',string>;
export interface MountOptions {
  state?: State;
  background?: string | number | null;
  quality?: Quality | 'auto';
  paused?: boolean;
  interactive?: boolean;
  pixelRatio?: number;
  fps?: number;
  shadow?: boolean;
}
export interface View { yaw: number; pitch: number; zoom: number; }
export interface Frame extends Partial<View> {
  state?: State;
  time?: number;
  amplitude?: number | null;
}
export interface Avatar {
  root: Group;
  update(time?:number, state?:State, amplitude?:number|null): {
    lift:number; lean:number; turn:number; nod:number; squash:number;
    left:number[]; right:number[]; fl:number[]; fr:number[]; stride:number; voice:number;
  };
  dispose():void;
}
export interface Controller {
  canvas:HTMLCanvasElement;
  avatar:Avatar;
  renderer:WebGLRenderer;
  camera:OrthographicCamera;
  scene:Scene;
  setState(state:State):void;
  getState():State;
  setBackground(background:string|number|null):void;
  setAmplitude(value:number|null):void;
  setView(yaw?:number,pitch?:number,zoom?:number):void;
  getView():View;
  setPaused(value:boolean):void;
  seek(seconds:number):void;
  renderAt(frame?:Frame):void;
  png(maxEdge?:number,format?:[number,number]|null):Promise<Blob>;
  record(options?:{audio?:MediaStream|null;size?:[number,number]|null}):()=>Promise<Blob>;
  dispose():void;
}
export function createAvatar(options?:{quality?:Quality|'model'}):Avatar;
export function mount(canvas:HTMLCanvasElement, options?:MountOptions):Controller;

export interface AnimationInfo {
 readonly id:State; readonly group:string; readonly name:string; readonly description:string;
 readonly seconds:number; readonly poster:number; readonly hold:number; readonly event:string; readonly confirmed:boolean;
}
export const catalog: readonly AnimationInfo[];
export type EventData={ confirmed?:boolean; amplitude?:number };
export type Dispatch = (event:string,data?:EventData)=>boolean;
export function selectAnimation(event:string,data?:EventData):State|null;
export function createDirector(controller: Controller, options?:{reducedMotion?:boolean}): {
  begin():Dispatch; dispatch:Dispatch; cancel():boolean; dispose():void;
};
