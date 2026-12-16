import {View} from 'react-native'
import {useLingui} from '@lingui/react/macro'
import {useRoute} from '@react-navigation/native'

import {makeTopicLink} from '#/lib/routes/links'
import {topicKey} from '#/lib/strings/topics'
import {atoms as a, useTheme} from '#/alf'
import {ChevronRight_Stroke2_Corner0_Rounded as ChevronRightIcon} from '#/components/icons/Chevron'
import {InlineLinkText} from '#/components/Link'
import {Text} from '#/components/Typography'

export function PostTopic({
  value,
  large = false,
}: {
  value: string
  large?: boolean
}) {
  const t = useTheme()
  const {t: l} = useLingui()
  const route = useRoute()
  const currentTopic =
    route.name === 'TopicFeed' && route.params && 'topic' in route.params
      ? route.params.topic
      : undefined
  const isCurrentTopic =
    typeof currentTopic === 'string' &&
    topicKey(currentTopic) === topicKey(value)
  const textProps = {
    testID: 'postTopic',
    emoji: true,
    numberOfLines: 1,
    style: [
      a.flex_shrink,
      large ? [a.text_lg, a.leading_snug] : [a.text_md, a.leading_tight],
      t.atoms.text_contrast_medium,
    ],
  }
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
      {isCurrentTopic ? (
        <Text {...textProps}>{value}</Text>
      ) : (
        <InlineLinkText
          {...textProps}
          to={makeTopicLink(value)}
          label={l`View topic ${value}`}
          disableMismatchWarning
          onPress={event => event.stopPropagation()}>
          {value}
        </InlineLinkText>
      )}
    </View>
  )
}
