'use client';

import * as React from 'react';
import { latestQuestion, type ChatMessageData } from './chat-messages';

type Follow = 'question' | 'end' | 'nothing';

const ROOM_ABOVE_QUESTION = 16;
const NEAR_END = 48;
const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);

function useLatest<T>(value: T) {
  const latest = React.useRef(value);
  React.useLayoutEffect(() => {
    latest.current = value;
  });
  return latest;
}

function movedByPerson(element: HTMLElement, placedTop: number | null) {
  if (placedTop === null) return false;
  const furthestTop = element.scrollHeight - element.clientHeight;
  const heldBackByShorterContent = placedTop > furthestTop && element.scrollTop >= furthestTop - 1;
  return !heldBackByShorterContent && Math.abs(element.scrollTop - placedTop) > 1;
}

/**
 * Holds a new question near the top while its reply streams in below it, then follows the reply's end once it outgrows
 * the window. Any scroll the person makes, by wheel, touch, keys or the scrollbar, stops it until the next question.
 * A spacer after the last message keeps the room the question needs at the top, so nothing jumps as the reply grows.
 */
export function useChatScroll(messages: ChatMessageData[], isReplying: boolean, sendCount: number) {
  const viewport = React.useRef<HTMLElement>(null);
  const spacer = React.useRef<HTMLDivElement>(null);
  const follow = React.useRef<Follow>('nothing');
  const placedTop = React.useRef<number | null>(null);
  const [isAway, setIsAway] = React.useState(false);
  const questionId = latestQuestion(messages)?.id;

  const scrollTo = (top: number) => {
    viewport.current!.scrollTop = top;
    placedTop.current = viewport.current!.scrollTop;
  };
  const contentHeight = () => spacer.current!.offsetTop;
  const scrollToEnd = () => scrollTo(contentHeight() - viewport.current!.clientHeight);

  const holdQuestion = () => {
    const question = viewport.current!.querySelector<HTMLElement>(`[data-message-id="${CSS.escape(questionId ?? '')}"]`);
    if (!question) return;
    const top = Math.max(0, question.offsetTop - ROOM_ABOVE_QUESTION);
    const heightBelow = contentHeight() - top;
    const windowHeight = viewport.current!.clientHeight;
    spacer.current!.style.height = `${Math.max(0, windowHeight - heightBelow)}px`;
    if (heightBelow > windowHeight && isReplying) follow.current = 'end';
    else scrollTo(top);
  };

  const keepPlace = useLatest(() => {
    if (follow.current === 'question') holdQuestion();
    if (follow.current === 'end') scrollToEnd();
    if (follow.current === 'end' && !isReplying) follow.current = 'nothing';
  });
  const checkAway = () => setIsAway(contentHeight() - viewport.current!.scrollTop - viewport.current!.clientHeight > NEAR_END);

  React.useLayoutEffect(() => {
    if (messages.length) scrollToEnd();
  }, []);

  const asked = React.useRef({ questionId, sendCount });
  React.useLayoutEffect(() => {
    const isNewQuestion = questionId !== undefined && questionId !== asked.current.questionId;
    if (isNewQuestion || sendCount !== asked.current.sendCount) follow.current = 'question';
    asked.current = { questionId, sendCount };
    keepPlace.current();
  });

  React.useEffect(() => {
    const element = viewport.current!;
    const listening = new AbortController();
    const letGo = () => { follow.current = 'nothing'; };
    const onKeyDown = (event: KeyboardEvent) => { if (SCROLL_KEYS.has(event.key) && event.target === element) letGo(); };
    const onScroll = () => {
      if (movedByPerson(element, placedTop.current)) letGo();
      checkAway();
    };
    const options = { passive: true, signal: listening.signal };
    element.addEventListener('wheel', letGo, options);
    element.addEventListener('touchmove', letGo, options);
    element.addEventListener('keydown', onKeyDown, options);
    element.addEventListener('scroll', onScroll, options);
    const resizes = new ResizeObserver(() => {
      keepPlace.current();
      checkAway();
    });
    resizes.observe(element);
    resizes.observe(element.firstElementChild!);
    return () => {
      listening.abort();
      resizes.disconnect();
    };
  }, []);

  const jumpToLatest = () => {
    follow.current = isReplying ? 'end' : 'nothing';
    scrollToEnd();
    setIsAway(false);
  };
  return { viewport, spacer, isAway, jumpToLatest };
}
