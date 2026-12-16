import {View} from 'react-native'
import {useLingui} from '@lingui/react/macro'

import {makeTopicLink} from '#/lib/routes/links'
import {atoms as a, useTheme} from '#/alf'
import {ChevronRight_Stroke2_Corner0_Rounded as ChevronRightIcon} from '#/components/icons/Chevron'
import {InlineLinkText} from '#/components/Link'

export function PostTopic({
  value,
  large = false,
}: {
  value: string
  large?: boolean
}) {
  const t = useTheme()
  const {t: l} = useLingui()
  return (
    <View
      style={[
        a.flex_row,
        a.align_center,
        a.flex_shrink,
        a.gap_2xs,
        a.ml_2xs,
        {maxWidth: '40%'},
      ]}>
      <ChevronRightIcon
        aria-hidden
        size="xs"
        style={t.atoms.text_contrast_medium}
      />
      <InlineLinkText
        to={makeTopicLink(value)}
        label={l`View topic ${value}`}
        disableMismatchWarning
        onPress={event => event.stopPropagation()}
        testID="postTopic"
        emoji
        numberOfLines={1}
        style={[
          a.flex_shrink,
          large ? [a.text_lg, a.leading_snug] : [a.text_md, a.leading_tight],
          t.atoms.text_contrast_medium,
        ]}>
        {value}
      </InlineLinkText>
    </View>
  )
}
