import InfluencerCard, { type InfluencerCardProps } from './InfluencerCard';
import '../../../styles/features/Advertiser/InfluencerCard.css';

const dummyData: InfluencerCardProps[] = [
  {
    imageUrl: '/dummy-avatar.png',
    nickname: 'wws_min',
    displayName: 'LEAPER NICKNAME',
    adTypes: ['짧은영상', '게시물'],
    platforms: [
      { platform: 'instagram', accountName: 'wws_min', category: '생활', nickname: '왕왕왕', followers: 352 },
      { platform: 'naver', accountName: '왕왕왕', category: '생활', nickname: '왕왕왕', followers: 352 },
    ],
  },
  {
    imageUrl: '/dummy-avatar.png',
    nickname: 'wws_min',
    displayName: 'LEAPER NICKNAME',
    adTypes: ['짧은영상', '게시물'],
    platforms: [
      { platform: 'instagram', accountName: 'wws_min', category: '생활', nickname: '왕왕왕', followers: 352 },
      { platform: 'naver', accountName: '왕왕왕', category: '생활', nickname: '왕왕왕', followers: 352 },
    ],
  },
];

export default function InfluencerList() {
  return (
    <div className="il-list">
      {dummyData.map((inf, i) => (
        <InfluencerCard key={i} {...inf} />
      ))}
    </div>
  );
}