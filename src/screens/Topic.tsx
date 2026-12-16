import {useCallback, useMemo, useState} from 'react'
import {type ListRenderItemInfo, View} from 'react-native'
import {plural} from '@lingui/core/macro'
import {useLingui} from '@lingui/react/macro'
import {type NativeStackScreenProps} from '@react-navigation/native-stack'
import {useQueryClient} from '@tanstack/react-query'

import {HITSLOP_10} from '#/lib/constants'
import {useInitialNumToRender} from '#/lib/hooks/useInitialNumToRender'
import {useOpenComposer} from '#/lib/hooks/useOpenComposer'
import {usePostViewTracking} from '#/lib/hooks/usePostViewTracking'
import {makeTopicLink} from '#/lib/routes/links'
import {type CommonNavigatorParams} from '#/lib/routes/types'
import {shareUrl} from '#/lib/sharing'
import {cleanError} from '#/lib/strings/errors'
import {enforceLen} from '#/lib/strings/helpers'
import {useProfileQuery} from '#/state/queries/profile'
import {
  searchPostsV2QueryKey,
  useSearchPostsV2Query,
} from '#/state/queries/search-posts-v2'
import {useSession} from '#/state/session'
import {useRecentTopic} from '#/view/com/composer/topics/recentTopics'
import {Pager} from '#/view/com/pager/Pager'
import {TabBar} from '#/view/com/pager/TabBar'
import {Post, POST_AVATAR_INSET} from '#/view/com/post/Post'
import {FAB} from '#/view/com/util/fab/FAB'
import {List} from '#/view/com/util/List'
import {formatCount} from '#/view/com/util/numeric/format'
import {UserAvatar} from '#/view/com/util/UserAvatar'
import {atoms as a, useTheme, web} from '#/alf'
import {Button, ButtonIcon} from '#/components/Button'
import {ArrowShareRight_Stroke2_Corner2_Rounded as ShareArrowIcon} from '#/components/icons/Arrow'
import {ArrowOutOfBoxModified_Stroke2_Corner2_Rounded as Share} from '#/components/icons/ArrowOutOfBox'
import {Clock_Stroke2_Corner0_Rounded as ClockIcon} from '#/components/icons/Clock'
import {EditBig_Stroke2_Corner2_Rounded as EditIcon} from '#/components/icons/EditBig'
import {Flame_Stroke2_Corner1_Rounded as FlameIcon} from '#/components/icons/Flame'
import * as Layout from '#/components/Layout'
import {ListFooter, ListMaybePlaceholder} from '#/components/Lists'
import * as Menu from '#/components/Menu'
import {Pressable} from '#/components/Pressable'
import {Text} from '#/components/Typography'
import {Features, useAnalytics} from '#/analytics'
import {app} from '#/lexicons'

const renderItem = ({
  item,
}: ListRenderItemInfo<app.bsky.feed.defs.PostView>) => {
  return <Post post={item} />
}

const keyExtractor = (item: app.bsky.feed.defs.PostView, index: number) => {
  return `${item.uri}-${index}`
}

export default function TopicScreen({
  route,
}: NativeStackScreenProps<CommonNavigatorParams, 'Topic'>) {
  const {topic} = route.params
  const {t: l} = useLingui()

  const headerTitle = useMemo(() => {
    return enforceLen(decodeURIComponent(topic), 24, true, 'middle')
  }, [topic])

  const onShare = useCallback(() => {
    const url = new URL('https://bsky.app')
    url.pathname = `/topic/${topic}`
    void shareUrl(url.toString())
  }, [topic])

  const [activeTab, setActiveTab] = useState(0)

  const onPageSelected = (index: number) => {
    setActiveTab(index)
  }

  const sections = useMemo(() => {
    return [
      {
        title: l`Top`,
        component: (
          <TopicScreenTab
            query={decodeURIComponent(topic)}
            sort="top"
            active={activeTab === 0}
          />
        ),
      },
      {
        title: l`Latest`,
        component: (
          <TopicScreenTab
            query={decodeURIComponent(topic)}
            sort="latest"
            active={activeTab === 1}
          />
        ),
      },
    ]
  }, [l, topic, activeTab])

  return (
    <Layout.Screen>
      <Pager
        onPageSelected={onPageSelected}
        renderTabBar={props => (
          <Layout.Center style={[a.z_10, web([a.sticky, {top: 0}])]}>
            <Layout.Header.Outer noBottomBorder>
              <Layout.Header.BackButton />
              <Layout.Header.Content>
                <Layout.Header.TitleText>{headerTitle}</Layout.Header.TitleText>
              </Layout.Header.Content>
              <Layout.Header.Slot>
                <Button
                  label={l`Share`}
                  size="small"
                  variant="ghost"
                  color="primary"
                  shape="round"
                  onPress={onShare}
                  hitSlop={HITSLOP_10}
                  style={[{right: -3}]}>
                  <ButtonIcon icon={Share} size="md" />
                </Button>
              </Layout.Header.Slot>
            </Layout.Header.Outer>
            <TabBar items={sections.map(section => section.title)} {...props} />
          </Layout.Center>
        )}
        initialPage={0}>
        {sections.map((section, i) => (
          <View key={i}>{section.component}</View>
        ))}
      </Pager>
    </Layout.Screen>
  )
}

export function TopicFeedScreen({
  route,
}: NativeStackScreenProps<CommonNavigatorParams, 'TopicFeed'>) {
  const {t: l} = useLingui()
  const ax = useAnalytics()
  const topic = route.params?.topic
  if (
    topic &&
    ax.features.enabled(Features.TopicsEnable) &&
    app.bsky.feed.post.topic.matches({value: topic})
  ) {
    return <TopicFeed key={topic} topic={topic} />
  }

  return (
    <Layout.Screen>
      <Layout.Center>
        <Layout.Header.Outer>
          <Layout.Header.BackButton />
          <Layout.Header.Content>
            <Layout.Header.TitleText>{l`Topic`}</Layout.Header.TitleText>
          </Layout.Header.Content>
        </Layout.Header.Outer>
        <Text style={a.p_lg}>{l`This topic is unavailable.`}</Text>
      </Layout.Center>
    </Layout.Screen>
  )
}

function TopicFeed({topic}: {topic: string}) {
  const {t: l, i18n} = useLingui()
  const t = useTheme()
  const {currentAccount} = useSession()
  const {data: profile} = useProfileQuery({did: currentAccount?.did})
  const {openComposer} = useOpenComposer()
  const queryClient = useQueryClient()
  const [sort, setSort] = useState<'top' | 'latest'>('top')
  const topicInfo = useRecentTopic(topic)
  const count = topicInfo?.postCountWindow
  const composeLabel = l`Post about ${topic}`

  const onCompose = () => {
    openComposer({
      topic: {value: topic},
      onPostSuccess: () => {
        void queryClient.invalidateQueries({
          queryKey: searchPostsV2QueryKey({query: '', sort, topic}),
        })
      },
    })
  }

  return (
    <Layout.Screen>
      <Layout.Center style={a.z_10}>
        <Layout.Header.Outer>
          <Layout.Header.BackButton />
          <Layout.Header.Content align="left">
            <Layout.Header.TitleText>{topic}</Layout.Header.TitleText>
            {count !== undefined && (
              <Layout.Header.SubtitleText>
                {plural(count, {
                  one: '# recent post',
                  other: `${formatCount(i18n, count)} recent posts`,
                })}
              </Layout.Header.SubtitleText>
            )}
          </Layout.Header.Content>
          <Layout.Header.Slot>
            <Button
              label={l`Share topic`}
              size="small"
              variant="ghost"
              color="secondary"
              shape="round"
              hitSlop={HITSLOP_10}
              onPress={() =>
                void shareUrl(
                  new URL(makeTopicLink(topic), 'https://bsky.app').toString(),
                )
              }>
              <ButtonIcon icon={ShareArrowIcon} size="md" />
            </Button>
          </Layout.Header.Slot>
          <Layout.Header.Slot>
            <Menu.Root>
              <Menu.Trigger label={l`Sort topic posts`}>
                {({props}) => (
                  <Button
                    label={l`Sort topic posts`}
                    size="small"
                    color="secondary"
                    shape="round"
                    {...props}>
                    <ButtonIcon
                      icon={sort === 'top' ? FlameIcon : ClockIcon}
                      size="md"
                    />
                  </Button>
                )}
              </Menu.Trigger>
              <Menu.Outer>
                <Menu.Group>
                  <Menu.Item label={l`Popular`} onPress={() => setSort('top')}>
                    <Menu.ItemIcon icon={FlameIcon} />
                    <Menu.ItemText>{l`Popular`}</Menu.ItemText>
                    <Menu.ItemRadio selected={sort === 'top'} />
                  </Menu.Item>
                  <Menu.Item
                    label={l`Recent`}
                    onPress={() => setSort('latest')}>
                    <Menu.ItemIcon icon={ClockIcon} />
                    <Menu.ItemText>{l`Recent`}</Menu.ItemText>
                    <Menu.ItemRadio selected={sort === 'latest'} />
                  </Menu.Item>
                </Menu.Group>
              </Menu.Outer>
            </Menu.Root>
          </Layout.Header.Slot>
        </Layout.Header.Outer>
        {currentAccount && (
          <Pressable
            testID="topicComposePrompt"
            accessibilityRole="button"
            accessibilityLabel={composeLabel}
            accessibilityHint={undefined}
            style={({pressed, hovered}) => [
              a.flex_row,
              a.align_center,
              a.w_full,
              a.pr_md,
              a.py_sm,
              a.border_b,
              t.atoms.border_contrast_low,
              pressed || hovered ? t.atoms.bg_contrast_50 : t.atoms.bg,
              {columnGap: 10, paddingLeft: POST_AVATAR_INSET},
            ]}
            onPress={onCompose}>
            <UserAvatar
              size={42}
              avatar={profile?.avatar}
              type={profile?.associated?.labeler ? 'labeler' : 'user'}
            />
            <Text
              emoji
              numberOfLines={1}
              style={[a.flex_shrink, a.text_md, t.atoms.text_contrast_low]}>
              {composeLabel}
            </Text>
          </Pressable>
        )}
      </Layout.Center>
      <View style={a.flex_1}>
        <TopicScreenTab key={sort} query="" topic={topic} sort={sort} active />
      </View>
      {currentAccount && (
        <FAB
          testID="topicComposeFAB"
          onPress={onCompose}
          icon={<EditIcon size="lg" fill={t.palette.white} />}
          accessibilityRole="button"
          accessibilityLabel={composeLabel}
          accessibilityHint=""
        />
      )}
    </Layout.Screen>
  )
}

function TopicScreenTab({
  query,
  topic,
  sort,
  active,
}: {
  query: string
  topic?: string
  sort: 'top' | 'latest'
  active: boolean
}) {
  const {t: l} = useLingui()
  const initialNumToRender = useInitialNumToRender()
  const [isPTR, setIsPTR] = useState(false)
  const trackPostView = usePostViewTracking('Topic')

  const {
    data,
    isFetched,
    isFetchingNextPage,
    isLoading,
    isError,
    error,
    refetch,
    fetchNextPage,
    hasNextPage,
  } = useSearchPostsV2Query({
    query,
    topic,
    sort,
    enabled: active,
  })

  const posts = useMemo(() => {
    return data?.pages.flatMap(page => page.posts) || []
  }, [data])

  const onRefresh = useCallback(async () => {
    setIsPTR(true)
    await refetch()
    setIsPTR(false)
  }, [refetch])

  const onEndReached = useCallback(() => {
    if (isFetchingNextPage || !hasNextPage || error) return
    void fetchNextPage()
  }, [isFetchingNextPage, hasNextPage, error, fetchNextPage])

  return (
    <>
      {posts.length < 1 ? (
        <ListMaybePlaceholder
          isLoading={isLoading || !isFetched}
          isError={isError}
          onRetry={refetch}
          emptyType="results"
          emptyMessage={l`We couldn't find any results for that topic.`}
        />
      ) : (
        <List
          data={posts}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          refreshing={isPTR}
          onRefresh={() => void onRefresh()}
          onEndReached={onEndReached}
          onEndReachedThreshold={4}
          onItemSeen={trackPostView}
          desktopFixedHeight
          ListFooterComponent={
            <ListFooter
              isFetchingNextPage={isFetchingNextPage}
              error={cleanError(error)}
              onRetry={fetchNextPage}
            />
          }
          initialNumToRender={initialNumToRender}
          windowSize={11}
        />
      )}
    </>
  )
}
