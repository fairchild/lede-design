import type * as React from 'react';

const INPUT_METHOD_KEY_CODE = 229;

const isComposing = (event: React.KeyboardEvent) => event.nativeEvent.isComposing || event.keyCode === INPUT_METHOD_KEY_CODE;

export const isEscape = (event: React.KeyboardEvent) => event.key === 'Escape' && !isComposing(event);
export const isPlainEnter = (event: React.KeyboardEvent) => event.key === 'Enter' && !event.shiftKey && !isComposing(event);
