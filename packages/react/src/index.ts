/**
 * @mikedown/react: a React component around `bindMikeDownValue`.
 *
 *   <MikeDownEditor value={md} onChange={setMd} theme="auto" />
 */

export { MikeDownEditor } from './MikeDownEditor';
export type { MikeDownEditorProps } from './MikeDownEditor';
export { BASIC_FEATURES } from '@mikedown/core';
export type {
  MikeDownEditorHandle,
  MikeDownFeatures,
  MikeDownHost,
  MikeDownSettings,
  BindingTheme,
} from '@mikedown/core';
