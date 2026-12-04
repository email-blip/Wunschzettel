import { Redirect, useLocalSearchParams } from 'expo-router'

/** Einladungslink wunschzettel://beitreten?code=ABCD1234 -> Beitritts-Bildschirm. */
export default function JoinLink() {
  const { code } = useLocalSearchParams<{ code?: string }>()
  return <Redirect href={{ pathname: '/kreis/beitreten', params: code ? { code } : {} }} />
}
