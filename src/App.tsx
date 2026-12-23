import React, { useState, useEffect, useRef, Suspense, lazy } from 'react';
import { ThreeCanvas } from './components/ThreeCanvas';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { BuildingIncidentSection } from './components/BuildingIncidentSection';
import { PublishedWorksSection } from './components/PublishedWorksSection';
import { PublicInterestSection } from './components/PublicInterestSection';
import { Footer } from './components/Footer';

const AIChatbotWidget = lazy(() =>
  import('./components/AIChatbotWidget').then((m) => ({ default: m.AIChatbotWidget }))
);
const AdminPanel = lazy(() =>
  import('./components/AdminPanel').then((m) => ({ default: m.AdminPanel }))
);
const ExecutiveDashboardModal = lazy(() =>
  import('./components/ExecutiveDashboardModal').then((m) => ({ default: m.ExecutiveDashboardModal }))
);
const AdminAuthModal = lazy(() =>
  import('./components/AdminAuthModal').then((m) => ({ default: m.AdminAuthModal }))
);
const BureauStructureModal = lazy(() =>
  import('./components/BureauStructureModal').then((m) => ({ default: m.BureauStructureModal }))
);
import { defaultGroupWorks } from './data/bureauStructure';
import {
  auth,
  onAuthStateChanged,
  isAuthorizedAdminEmail,
  isPasscodeExemptAdminEmail,
  signOutAdmin,
  subscribeToAppData,
  subscribeToAdminData,
  seedFirestoreIfEmpty,
  syncAllDataToFirestore,
  logVisitorAction,
  defaultMusicSettings,
  defaultChatbotSettings,
  defaultNewsSubscribers,
  defaultNewsBroadcasts,
  defaultMarqueeTicker,
  fetchLatestPublicAppDataWithStatus,
  fetchFullPublishedWorksArchive,
  getCachedAppDataSnapshot,
  loadCachedAppDataSnapshotAsync,
  saveCachedAppDataSnapshot,
  type PublishedWorksCounts,
} from './firebase';
import { AppData, GroupWorkItem } from './types';
import { ShieldCheck, Network, ChevronRight, AlertTriangle } from 'lucide-react';
import { recordVisitorVisit } from './utils/analytics';
import { useSiteTheme } from './contexts/ThemeContext';

const ADMIN_VERIFIED_SESSION_KEY = 'sai_admin_verified_email';

// Default initial state
const initialData: AppData = {
  musicSettings: defaultMusicSettings,
  chatbotSettings: defaultChatbotSettings,
  newsSubscribers: defaultNewsSubscribers,
  newsBroadcasts: defaultNewsBroadcasts,
  marqueeTicker: defaultMarqueeTicker,
  groupWorks: defaultGroupWorks,
  heroStories: [
    {
      id: 'story-photo-1',
      title: 'ข่าวภาพนิ่ง: คณะผู้บริหารและผู้ตรวจเงินแผ่นดินลงพื้นที่ตรวจสอบงานโครงสร้างและข้อเท็จจริง',
      subtitle: 'ภาพชุดการประชุมแถลงข่าวและตรวจสอบแบบแปลนวิศวกรรมร่วมกับ วสท. และกรมโยธาธิการฯ เพื่อความปลอดภัยสูงสุดของบุคลากรและประชาชน',
      category: 'ข่าวภาพนิ่ง / ภาพกิจกรรม',
      imageUrl: '/src/assets/images/sai_press_photo_1791791796122.jpg',
      linkUrl: '#incident-timeline',
      date: '12 ตุลาคม 2569',
      badge: '📷 ข่าวภาพนิ่ง',
      mediaType: 'photo',
      order: 1
    },
    {
      id: 'story-info-1',
      title: 'Infographic: สรุปผลสัมฤทธิ์การตรวจเงินแผ่นดิน คืนเงินหลวงกลับสู่ชาติกว่า 1.8 หมื่นล้านบาท',
      subtitle: 'เปิด 4 ยุทธศาสตร์การตรวจสอบเชิงรุก สถิติการตรวจพบข้อบกพร่อง และดัชนีความโปร่งใสทางการเงินการคลังภาครัฐ 98%',
      category: 'อินโฟกราฟิกสรุปสาระสำคัญ',
      imageUrl: '/src/assets/images/sai_infographic_stats_1791791809566.jpg',
      linkUrl: '#published-works',
      date: '11 ตุลาคม 2569',
      badge: '📊 Infographic',
      mediaType: 'infographic',
      order: 2
    },
    {
      id: 'story-video-1',
      title: 'ข่าววิดีโอ: เปิดห้องส่งสตูดิโอ สตง. ถ่ายทอดสดเจาะลึกงบประมาณและข้อมูลการตรวจสอบแบบเรียลไทม์',
      subtitle: 'รายการพิเศษ PR - SAI Thailand Global Broadcast อัปเดตภารกิจป้องปรามการทุจริตและการใช้จ่ายงบประมาณแผ่นดิน',
      category: 'รายการโทรทัศน์ / วิดีโอ',
      imageUrl: '/src/assets/images/sai_video_broadcast_1791791820641.jpg',
      linkUrl: '#viral-clips',
      date: '10 ตุลาคม 2569',
      badge: '🎬 ข่าววิดีโอ',
      mediaType: 'video',
      order: 3
    },
    {
      id: 'story-1',
      title: 'นวัตกรรม Digital Audit & MRV พลิกโฉมความโปร่งใสภาครัฐด้วย Data Analytics',
      subtitle: 'ระบบเชื่อมโยงข้อมูล Data Analytics และมาตรวัดอัจฉริยะ ติดตามการใช้จ่ายงบประมาณแผ่นดินแบบเรียลไทม์',
      category: 'นวัตกรรมดิจิทัล สตง.',
      imageUrl: '/src/assets/images/sai_digital_network_1791693065277.jpg',
      linkUrl: 'https://pr-request-system.vercel.app',
      date: '10 ตุลาคม 2569',
      badge: '📊 Digital Map',
      mediaType: 'infographic',
      order: 4
    },
    {
      id: 'story-4',
      title: 'ศูนย์บัญชาการตรวจเงินแผ่นดิน: เทคโนโลยี AI สกัดกั้นการทุจริตเชิงรุก',
      subtitle: 'ทีมผู้ตรวจการมืออาชีพใช้ AI ตรวจสอบเส้นทางงบประมาณและข้อมูลการจัดซื้อจัดจ้างภาครัฐ',
      category: 'ภารกิจตรวจสอบ',
      imageUrl: '/src/assets/images/sai_audit_hero_1791689796943.jpg',
      linkUrl: 'https://youtube.com',
      date: '8 ตุลาคม 2569',
      badge: '🎬 สารคดีวิดีโอ',
      mediaType: 'video',
      order: 5
    },
    {
      id: 'story-5',
      title: 'แคมเปญพลังพลเมือง: ร่วมตรวจสอบงบประมาณท้องถิ่นทั่วไทย',
      subtitle: 'เปิดช่องทางประชาชนมีส่วนร่วมแจ้งเบาะแสผ่านสายด่วน 1730 และสื่อประชาสัมพันธ์สร้างสรรค์',
      category: 'การมีส่วนร่วมประชาชน',
      imageUrl: '/src/assets/images/sai_public_campaign_1791689820118.jpg',
      linkUrl: 'https://pr-request-system.vercel.app',
      date: '6 ตุลาคม 2569',
      badge: '📷 ภาพกิจกรรม',
      mediaType: 'photo',
      order: 6
    },
    {
      id: 'story-2',
      title: 'เชื่อมโยงเครือข่ายความโปร่งใสไทยสู่มาตรฐานสากล (Global Data Node)',
      subtitle: 'การประสานพลังองค์กรตรวจเงินแผ่นดินระดับโลก ขับเคลื่อนธรรมาภิบาลและความรับผิดชอบทางการเงิน',
      category: 'ความร่วมมือสากล',
      imageUrl: '/src/assets/images/sai_earth_hologram_1791693076088.jpg',
      linkUrl: 'https://pr-request-system.vercel.app',
      date: '4 ตุลาคม 2569',
      badge: 'ยุทธศาสตร์ สตง.',
      mediaType: 'infographic',
      order: 7
    },
    {
      id: 'story-3',
      title: 'รายงานสถานการณ์และมาตรการวิศวกรรม: อาคาร สตง. ทรุดตัว ล่าสุด',
      subtitle: 'วสท. และกรมโยธาธิการฯ ยืนยันโครงสร้างแกนกลางมั่นคง แผนความปลอดภัยฉุกเฉินและ Digital Audit 100%',
      category: 'แถลงการณ์สำคัญ',
      imageUrl: '/src/assets/images/sai_building_inspection_1791689807795.jpg',
      linkUrl: '#incident-timeline',
      date: '2 ตุลาคม 2569',
      badge: '📷 ข้อเท็จจริง',
      mediaType: 'photo',
      order: 8
    }
  ],
  knowledgeBase: [
    {
      id: 'kb-1',
      title: 'ภารกิจและอำนาจหน้าที่ของ สตง. (SAI Thailand)',
      category: 'องค์กรและภารกิจ',
      content: 'สำนักงานการตรวจเงินแผ่นดิน (สตง.) เป็นองค์กรอิสระตามรัฐธรรมนูญ ทำหน้าที่ตรวจสอบการใช้จ่ายเงินแผ่นดินของหน่วยงานของรัฐทุกแห่ง เพื่อให้การใช้จ่ายเงินงบประมาณเป็นไปอย่างคุ้มค่า โปร่งใส เกิดประโยชน์สูงสุดแก่ประเทศชาติและประชาชน ตามหลักธรรมาภิบาลและความรับผิดชอบต่อสาธารณะ',
      sourceType: 'raw_text',
      dateAdded: '2026-10-01'
    },
    {
      id: 'kb-2',
      title: 'บทบาทของสำนักประชาสัมพันธ์และสื่อสารองค์กร',
      category: 'งานประชาสัมพันธ์',
      content: 'สำนักประชาสัมพันธ์และสื่อสารองค์กร (PR - SAI Thailand) รับผิดชอบการเผยแพร่ข้อมูลข่าวสาร ผลการตรวจสอบ นโยบาย กิจกรรม และสื่อสารสร้างความรู้ความเข้าใจเกี่ยวกับการตรวจเงินแผ่นดินแก่ประชาชน สื่อมวลชน และหน่วยรับตรวจ พร้อมทั้งเปิดช่องทางบริการขอรับการสนับสนุนสื่อประชาสัมพันธ์ผ่านระบบ https://pr-request-system.vercel.app',
      sourceType: 'url',
      sourceUrl: 'https://pr-request-system.vercel.app',
      dateAdded: '2026-10-02'
    },
    {
      id: 'kb-3',
      title: 'ข้อเท็จจริงและมาตรการ: เหตุการณ์อาคาร สตง. ทรุดตัว',
      category: 'สถานการณ์อาคาร สตง.',
      content: 'จากเหตุการณ์ตรวจพบการทรุดตัวของโครงสร้างฐานรากบางจุดของอาคารสำนักงาน สตง. ทางผู้บริหารได้สั่งการอพยพตามแผนความปลอดภัยฉุกเฉินทันที พร้อมแต่งตั้งคณะทำงานร่วมกับวิศวกรรมสถานแห่งประเทศไทย (วสท.) และกรมโยธาธิการและผังเมืองเข้าตรวจสอบเชิงวิศวกรรม ผลการตรวจสอบเบื้องต้นพบว่าเป็นปัญหาการทรุดตัวเฉพาะส่วนฐานรากย่อย ไม่กระทบเสาหลักของอาคารหลัก แต่เพื่อความปลอดภัยสูงสุด ได้สั่งปิดพื้นที่ควบคุมและเปิดระบบศูนย์ปฏิบัติการชั่วคราวและการทำงานแบบ Hybrid/Digital Audit โดยการให้บริการประชาชนและภารกิจตรวจสอบเงินแผ่นดินทั่วประเทศยังดำเนินไปอย่างต่อเนื่อง 100%',
      sourceType: 'pdf_summary',
      dateAdded: '2026-10-05'
    },
    {
      id: 'kb-4',
      title: 'ช่องทางติดต่อและร้องเรียนเบาะแสการใช้เงินแผ่นดิน',
      category: 'บริการประชาชน',
      content: 'ประชาชนสามารถแจ้งเบาะแสการใช้จ่ายเงินแผ่นดินที่น่าสงสัย หรือติดตามผลการตรวจสอบได้ผ่านสายด่วน สตง. 1730 หรือช่องทางออนไลน์ เว็บไซต์หลัก และสำนักประชาสัมพันธ์และสื่อสารองค์กร',
      sourceType: 'raw_text',
      dateAdded: '2026-10-06'
    }
  ],
  publishedWorks: [
    {
      id: 'work-v-reel1',
      title: '1 นาทีเข้าใจ! เงินภาษีของเรา สตง. ตรวจสอบอย่างไร? (Shorts)',
      category: 'วิดีโอ & สารคดี',
      description: 'คลิปสั้นแนวตั้งสรุปเข้าใจง่ายใน 1 นาที เจาะลึกกระบวนการตรวจสอบเงินแผ่นดินตั้งแต่ต้นน้ำถึงปลายน้ำ พร้อมตัวอย่างการคืนเงินหลวงกลับสู่แผ่นดิน',
      linkUrl: 'https://youtube.com',
      imageUrl: '/src/assets/images/sai_video_broadcast_1791791820641.jpg',
      publishDate: '2026-10-13',
      views: '320,400',
      badge: '📱 9:16 Short',
      mediaType: 'video',
      resolution: '9:16',
      duration: '00:58',
      creator: 'PR - SAI Thailand'
    },
    {
      id: 'work-video-1',
      title: 'วิดีโอข่าว: สตูดิโอสื่อสารองค์กร สตง. รายงานความคืบหน้าการทำงานเชิงรุกผ่านระบบคลาวด์',
      category: 'วิดีโอ & สารคดี',
      description: 'คลิปวิดีโอรายงานข่าวพิเศษจากศูนย์บัญชาการประชาสัมพันธ์และการสื่อสาร แสดงระบบ Digital Audit ที่ดำเนินงานต่อเนื่อง 100% แม้ในสถานการณ์ฉุกเฉิน',
      linkUrl: 'https://youtube.com',
      imageUrl: '/src/assets/images/sai_video_broadcast_1791791820641.jpg',
      publishDate: '2026-10-10',
      views: '185,300',
      badge: '🎬 16:9 HD',
      mediaType: 'video',
      resolution: '16:9',
      duration: '02:35',
      creator: 'ศูนย์สื่อสารองค์กร สตง.'
    },
    {
      id: 'work-cinema-1',
      title: 'สารคดีภาพยนตร์: มหากาพย์พิทักษ์เงินแผ่นดิน ยุทธศาสตร์การตรวจสอบแห่งทศวรรษ',
      category: 'วิดีโอ & สารคดี',
      description: 'สารคดีฉบับภาพยนตร์สัดส่วนจอกว้าง 21:9 ถ่ายทอดประวัติศาสตร์และการปฏิรูปกระบวนการตรวจสอบงบประมาณแผ่นดินไทยสู่ยุคปัญญาประดิษฐ์',
      linkUrl: 'https://youtube.com',
      imageUrl: '/src/assets/images/sai_audit_hero_1791689796943.jpg',
      publishDate: '2026-10-08',
      views: '241,800',
      badge: '🎥 21:9 Ultrawide',
      mediaType: 'video',
      resolution: '21:9',
      duration: '04:12',
      creator: 'ฝ่ายผลิตสื่อสารคดี สตง.'
    },
    {
      id: 'work-info-1',
      title: 'อินโฟกราฟิก: สรุปผลการตรวจสอบงบประมาณแผ่นดินและการรักษาผลประโยชน์ชาติ ปี 2568-2569',
      category: 'อินโฟกราฟิก',
      description: 'แผนภูมิสรุปตัวเลขสถิติ ผลสัมฤทธิ์การตรวจสอบเชิงป้องกัน ข้อสังเกตสำคัญในโครงการจัดซื้อจัดจ้าง และการคืนเงินหลวงกลับสู่แผ่นดิน เข้าใจง่ายในหน้าเดียว',
      linkUrl: '/src/assets/images/sai_infographic_stats_1791791809566.jpg',
      imageUrl: '/src/assets/images/sai_infographic_stats_1791791809566.jpg',
      publishDate: '2026-10-11',
      views: '218,900',
      badge: '📊 1:1 Square',
      mediaType: 'infographic',
      resolution: '1:1',
      duration: '10s Preview',
      creator: 'สำนักพัฒนานวัตกรรม สตง.'
    },
    {
      id: 'work-photo-1',
      title: 'ภาพชุดข่าวพิเศษ: คณะผู้ตรวจการ สตง. ลงพื้นที่ตรวจสอบโครงสร้างอาคารและรับฟังสรุปวิศวกรรม',
      category: 'ข่าวภาพนิ่ง',
      description: 'ประมวลภาพการลงพื้นที่ตรวจสอบเชิงลึกของทีมวิศวกรผู้เชี่ยวชาญ วสท. ร่วมกับผู้ว่าการตรวจเงินแผ่นดิน ในการตรวจวัดความมั่นคงของโครงสร้างอาคาร สตง.',
      linkUrl: '/src/assets/images/sai_press_photo_1791791796122.jpg',
      imageUrl: '/src/assets/images/sai_press_photo_1791791796122.jpg',
      publishDate: '2026-10-12',
      views: '142,500',
      badge: '📷 4:3 Studio',
      mediaType: 'photo',
      resolution: '4:3',
      duration: '10s Preview',
      creator: 'ช่างภาพประจำศูนย์สื่อสาร'
    },
    {
      id: 'work-v-reel2',
      title: 'เทคนิคดูป้ายโครงการก่อสร้างรัฐ รู้ทันทุจริตใน 3 ขั้นตอน (Reel)',
      category: 'วิดีโอ & สารคดี',
      description: 'วิดีโอสั้นแนวตั้งสอนวิธีอ่านป้ายโครงการก่อสร้างภาครัฐ สัญญา ราคากลาง ผู้รับเหมา และช่องทางร้องเรียนตรงถึง สตง. ผ่าน QR Code',
      linkUrl: 'https://youtube.com',
      imageUrl: '/src/assets/images/sai_public_campaign_1791689820118.jpg',
      publishDate: '2026-10-09',
      views: '410,200',
      badge: '📱 9:16 Reel',
      mediaType: 'video',
      resolution: '9:16',
      duration: '01:15',
      creator: 'PR - SAI Thailand Network'
    },
    {
      id: 'work-video-2',
      title: 'สารคดีเจาะลึก: เงินแผ่นดินทุกบาท เพื่อประโยชน์ชาติและประชาชน',
      category: 'วิดีโอ & สารคดี',
      description: 'สารคดีชุดพิเศษพาชมเบื้องหลังการทำงานของผู้ว่าการตรวจเงินแผ่นดินและทีมผู้ตรวจการมืออาชีพในการลงพื้นที่ทั่วประเทศ',
      linkUrl: 'https://youtube.com',
      imageUrl: '/src/assets/images/sai_digital_innovation_1791689830942.jpg',
      publishDate: '2026-10-05',
      views: '128,400',
      badge: '🎬 16:9 HD',
      mediaType: 'video',
      resolution: '16:9',
      duration: '03:40',
      creator: 'สำนักประชาสัมพันธ์ สตง.'
    },
    {
      id: 'work-cinema-2',
      title: 'AI Data Analytics: ยกระดับการตรวจสอบเส้นทางงบประมาณแบบเรียลไทม์',
      category: 'วิดีโอ & สารคดี',
      description: 'นวัตกรรมสัดส่วน 21:9 กว้างพิเศษ สาธิตการทำงานของซูเปอร์คอมพิวเตอร์และอัลกอริทึม AI ที่คอยตรวจจับเส้นทางการเงินที่ผิดปกติในโครงการรัฐทั่วไทย',
      linkUrl: 'https://youtube.com',
      imageUrl: '/src/assets/images/sai_digital_network_1791693065277.jpg',
      publishDate: '2026-10-06',
      views: '194,500',
      badge: '🎥 21:9 Ultrawide',
      mediaType: 'video',
      resolution: '21:9',
      duration: '02:50',
      creator: 'ศูนย์นวัตกรรมดิจิทัล สตง.'
    },
    {
      id: 'work-info-2',
      title: 'อินโฟกราฟิก: 5 กฎเหล็กโครงการจัดซื้อจัดจ้างภาครัฐที่ประชาชนและหน่วยรับตรวจควรรู้',
      category: 'อินโฟกราฟิก',
      description: 'คู่มือภาพอินโฟกราฟิกแสดงขั้นตอนการตรวจสอบความถูกต้องของสัญญา ความโปร่งใสของราคากลาง และเกณฑ์การประเมินความคุ้มค่าตามระเบียบ สตง.',
      linkUrl: 'https://pr-request-system.vercel.app',
      imageUrl: '/src/assets/images/sai_infographic_stats_1791791809566.jpg',
      publishDate: '2026-10-09',
      views: '96,400',
      badge: '📊 4:3 Classic',
      mediaType: 'infographic',
      resolution: '4:3',
      duration: '10s Preview',
      creator: 'กลุ่มงานวิชาการ สตง.'
    },
    {
      id: 'work-photo-2',
      title: 'ข่าวภาพนิ่ง: ภาพชุดกิจกรรมแคมเปญพลังพลเมือง เฝ้าระวังงบประมาณท้องถิ่นทั่วไทย',
      category: 'ข่าวภาพนิ่ง',
      description: 'ภาพบรรยากาศการจัดอบรมและสร้างความร่วมมือระหว่าง สตง. มหาวิทยาลัย และองค์กรภาคประชาสังคมในการมีส่วนร่วมติดตามงบประมาณแผ่นดิน',
      linkUrl: 'https://pr-request-system.vercel.app',
      imageUrl: '/src/assets/images/sai_public_campaign_1791689820118.jpg',
      publishDate: '2026-10-07',
      views: '73,200',
      badge: '📷 1:1 Square',
      mediaType: 'photo',
      resolution: '1:1',
      duration: '10s Preview',
      creator: 'เครือข่ายสื่อมวลชนภาคพลเมือง'
    },
    {
      id: 'work-photo-3',
      title: 'ข่าวภาพนิ่ง: วสท. ติดตั้งเครื่องตรวจวัดระดับมิลลิเมตร 3D Sensor ตรวจสอบอาคาร สตง.',
      category: 'ข่าวภาพนิ่ง',
      description: 'ภาพถ่ายเจ้าหน้าที่วิศวกรขณะติดตั้งเซนเซอร์วัดการเอียงและการเคลื่อนตัวของโครงสร้างหลัก พร้อมตรวจสอบค่าแบบเรียลไทม์ 24 ชม.',
      linkUrl: 'https://pr-request-system.vercel.app',
      imageUrl: '/src/assets/images/sai_building_inspection_1791689807795.jpg',
      publishDate: '2026-10-04',
      views: '112,800',
      badge: '📷 16:9 HD',
      mediaType: 'photo',
      resolution: '16:9',
      duration: '10s Preview',
      creator: 'ฝ่ายอาคารสถานที่ สตง.'
    },
    {
      id: 'work-info-3',
      title: 'อินโฟกราฟิก: แผนที่เชื่อมโยงเครือข่ายความโปร่งใสสู่มาตรฐานสากล (Global Data Node)',
      category: 'อินโฟกราฟิก',
      description: 'แผนผังแสดงเครือข่ายความร่วมมือของ สตง. ไทยกับองค์กรตรวจเงินแผ่นดินสากล ในการแลกเปลี่ยนข้อมูลป้องกันการฟอกเงินและการตรวจสอบข้ามพรมแดน',
      linkUrl: 'https://pr-request-system.vercel.app',
      imageUrl: '/src/assets/images/sai_earth_hologram_1791693076088.jpg',
      publishDate: '2026-10-02',
      views: '88,600',
      badge: '📊 21:9 Ultrawide',
      mediaType: 'infographic',
      resolution: '21:9',
      duration: '10s Preview',
      creator: 'สำนักการต่างประเทศ สตง.'
    },
    {
      id: 'work-v-reel3',
      title: 'สายด่วน สตง. 1730 ปรึกษาและแจ้งเบาะแสเงินแผ่นดิน 24 ชม. (Shorts)',
      category: 'วิดีโอ & สารคดี',
      description: 'คลิปสั้นแนวตั้งแนะนำช่องทางด่วนและวิธีการแจ้งเบาะแสการใช้จ่ายงบประมาณที่ผิดปกติ พร้อมระบบคุ้มครองพยานและความลับข้อมูล 100%',
      linkUrl: 'https://youtube.com',
      imageUrl: '/src/assets/images/sai_video_broadcast_1791791820641.jpg',
      publishDate: '2026-10-14',
      views: '289,300',
      badge: '📱 9:16 Short',
      mediaType: 'video',
      resolution: '9:16',
      duration: '00:52',
      creator: 'สายด่วน สตง. 1730'
    },
    {
      id: 'work-v-reel4',
      title: 'เบื้องหลังทีมวิศวกร วสท. ติดตั้ง 3D Laser Sensor ตรวจอาคาร สตง. (Reels)',
      category: 'วิดีโอ & สารคดี',
      description: 'คลิปสั้นแนวตั้งพาทัวร์จุดติดตั้งเซนเซอร์โครงสร้างความละเอียดระดับมิลลิเมตร แสดงผลสดบนหน้าจอ EOC Command Center แบบเรียลไทม์',
      linkUrl: 'https://youtube.com',
      imageUrl: '/src/assets/images/sai_building_inspection_1791689807795.jpg',
      publishDate: '2026-10-13',
      views: '356,800',
      badge: '📱 9:16 Reel',
      mediaType: 'video',
      resolution: '9:16',
      duration: '01:08',
      creator: 'ศูนย์ความปลอดภัยทางวิศวกรรม สตง.'
    },
    {
      id: 'work-v-reel5',
      title: 'AI Data Audit: ตรวจจับเส้นทางงบประมาณ 1 ล้านล้านบาท ใน 3 วินาที (Shorts)',
      category: 'วิดีโอ & สารคดี',
      description: 'คลิปสั้นแนวตั้งไฮไลต์ระบบ Supercomputer และ AI ที่ช่วยให้การตรวจสอบเงินแผ่นดินไทยก้าวสู่มาตรฐานผู้นำภูมิภาคอาเซียน',
      linkUrl: 'https://youtube.com',
      imageUrl: '/src/assets/images/sai_digital_network_1791693065277.jpg',
      publishDate: '2026-10-11',
      views: '420,100',
      badge: '📱 9:16 Short',
      mediaType: 'video',
      resolution: '9:16',
      duration: '00:45',
      creator: 'ฝ่ายพัฒนาระบบเทคโนโลยี สตง.'
    },
    {
      id: 'work-v-reel6',
      title: 'คุ้มครองพยาน 100% แจ้งทุจริตผ่านแอปพลิเคชัน สตง. ปลอดภัยไร้กังวล (Shorts)',
      category: 'วิดีโอ & สารคดี',
      description: 'คลิปสั้นแนวตั้งเผยขั้นตอนการเข้ารหัสข้อมูลลับขั้นสูงสุดสำหรับประชาชนผู้แจ้งเบาะแสการทุจริตเงินแผ่นดิน',
      linkUrl: 'https://youtube.com',
      imageUrl: '/src/assets/images/sai_audit_hero_1791689796943.jpg',
      publishDate: '2026-10-10',
      views: '335,000',
      badge: '📱 9:16 Short',
      mediaType: 'video',
      resolution: '9:16',
      duration: '00:50',
      creator: 'กลุ่มคุ้มครองพยาน สตง.'
    },
    {
      id: 'work-v-reel7',
      title: '3 ขั้นตอนตรวจเช็กงบประมาณ อบต./เทศบาล ใกล้บ้านคุณ (Reels)',
      category: 'วิดีโอ & สารคดี',
      description: 'วิธีตรวจสอบการใช้จ่ายงบประมาณขององค์กรปกครองส่วนท้องถิ่นง่ายๆ ผ่านระบบ Open Data สตง. เพื่อความโปร่งใสในชุมชน',
      linkUrl: 'https://youtube.com',
      imageUrl: '/src/assets/images/sai_public_campaign_1791689820118.jpg',
      publishDate: '2026-10-09',
      views: '298,400',
      badge: '📱 9:16 Reel',
      mediaType: 'video',
      resolution: '9:16',
      duration: '01:02',
      creator: 'สำนักตรวจเงินแผ่นดินภูมิภาค'
    },
    {
      id: 'work-v-reel8',
      title: 'ภารกิจผู้ตรวจการ สตง. ลุยพื้นที่ตรวจความช่วยเหลือเยียวยาน้ำท่วม (Shorts)',
      category: 'วิดีโอ & สารคดี',
      description: 'ติดตามเจ้าหน้าที่ สตง. ลงพื้นที่ตรวจสอบการแจกจ่ายเงินช่วยเหลือภัยพิบัติ เพื่อให้ถึงมือประชาชนผู้เดือดร้อนอย่างรวดเร็วและถูกต้อง',
      linkUrl: 'https://youtube.com',
      imageUrl: '/src/assets/images/sai_press_photo_1791791796122.jpg',
      publishDate: '2026-10-08',
      views: '412,600',
      badge: '📱 9:16 Short',
      mediaType: 'video',
      resolution: '9:16',
      duration: '00:55',
      creator: 'ศูนย์สื่อสารเฉพาะกิจ สตง.'
    },
    {
      id: 'work-v-reel9',
      title: 'ทำไมการจัดซื้อจัดจ้างภาครัฐต้องโปร่งใส? เข้าใจใน 45 วิ (Reels)',
      category: 'วิดีโอ & สารคดี',
      description: 'อธิบายหลักการ e-Bidding และการเปิดเผยราคากลาง เพื่อป้องกันการฮั้วประมูลและรักษาผลประโยชน์สูงสุดของประเทศ',
      linkUrl: 'https://youtube.com',
      imageUrl: '/src/assets/images/sai_infographic_stats_1791791809566.jpg',
      publishDate: '2026-10-07',
      views: '189,500',
      badge: '📱 9:16 Reel',
      mediaType: 'video',
      resolution: '9:16',
      duration: '00:45',
      creator: 'สำนักประชาสัมพันธ์และสื่อสารองค์กร'
    },
    {
      id: 'work-v-reel10',
      title: 'สตง. ผนึกกำลัง ป.ป.ช. และ ดีเอสไอ ปราบปรามเงินทอนโครงการรัฐ (Shorts)',
      category: 'วิดีโอ & สารคดี',
      description: 'แถลงร่วมมือระหว่างหน่วยงานตรวจสอบระดับชาติ บูรณาการฐานข้อมูลดิจิทัลตรวจจับเส้นทางการเงินที่ผิดปกติทันที',
      linkUrl: 'https://youtube.com',
      imageUrl: '/src/assets/images/sai_video_broadcast_1791791820641.jpg',
      publishDate: '2026-10-06',
      views: '520,300',
      badge: '📱 9:16 Short',
      mediaType: 'video',
      resolution: '9:16',
      duration: '01:10',
      creator: 'คณะทำงานปราบปรามการทุจริต สตง.'
    },
    {
      id: 'work-v-reel11',
      title: 'Smart Audit: นวัตกรรมโดรนสำรวจ 3D ตรวจสอบหน้างานจริง (Reels)',
      category: 'วิดีโอ & สารคดี',
      description: 'ภาพการใช้โดรนบินสำรวจโครงการก่อสร้างสะพานและถนนหลวง เปรียบเทียบความคืบหน้าจริงกับแผนงานในสัญญาอัตโนมัติ',
      linkUrl: 'https://youtube.com',
      imageUrl: '/src/assets/images/sai_digital_innovation_1791689830942.jpg',
      publishDate: '2026-10-05',
      views: '264,700',
      badge: '📱 9:16 Reel',
      mediaType: 'video',
      resolution: '9:16',
      duration: '00:58',
      creator: 'ศูนย์เทคโนโลยีสารสนเทศ สตง.'
    },
    {
      id: 'work-v-reel12',
      title: 'พลังพลเมืองตื่นรู้: ร่วมเป็นหูเป็นตา ปกป้องภาษีของพวกเรา (Shorts)',
      category: 'วิดีโอ & สารคดี',
      description: 'แคมเปญรณรงค์ระดับชาติส่งเสริมเยาวชนและประชาชนให้เห็นคุณค่าของเงินภาษี และร่วมตรวจสอบความคุ้มค่าของการใช้จ่ายภาครัฐ',
      linkUrl: 'https://youtube.com',
      imageUrl: '/src/assets/images/sai_public_campaign_1791689820118.jpg',
      publishDate: '2026-10-03',
      views: '378,900',
      badge: '📱 9:16 Short',
      mediaType: 'video',
      resolution: '9:16',
      duration: '01:05',
      creator: 'สำนักประชาสัมพันธ์และสื่อสารองค์กร'
    }
  ],
  viralClips: [
    {
      id: 'clip-v1',
      title: 'แถลงข่าวอย่างเป็นทางการ: ข้อเท็จจริงและมาตรการวิศวกรรมอาคาร สตง. (Live Studio)',
      creator: 'ศูนย์สื่อสารภาวะวิกฤต สตง. (Crisis PR Center)',
      views: '620K',
      duration: '02:35',
      thumbnail: '/src/assets/images/sai_video_broadcast_1791791820641.jpg',
      linkUrl: 'https://youtube.com',
      highlight: 'ถ่ายทอดสดจากห้องส่งสตูดิโอ สตง. ชี้แจงทุกประเด็นข้อสงสัย',
      mediaType: 'video'
    },
    {
      id: 'clip-v2',
      title: '1 นาทีเข้าใจ! เงินภาษีของเรา สตง. ตรวจสอบอย่างไร? (Motion Infographic)',
      creator: 'PR - SAI Thailand Media Team',
      views: '580K',
      duration: '01:14',
      thumbnail: '/src/assets/images/sai_infographic_stats_1791791809566.jpg',
      linkUrl: 'https://youtube.com',
      highlight: 'สรุปแบบอินโฟกราฟิกแอนิเมชันเข้าใจง่าย ยอดวิวทะลุ 5 แสนครั้งบน TikTok',
      mediaType: 'motion_graphic'
    },
    {
      id: 'clip-v3',
      title: 'เบื้องหลังทีมผู้ตรวจการ สตง. ลงพื้นที่ตรวจสอบงานวิศวกรรมจริง',
      creator: 'ทีมข่าวประชาสัมพันธ์ สตง.',
      views: '445K',
      duration: '01:50',
      thumbnail: '/src/assets/images/sai_press_photo_1791791796122.jpg',
      linkUrl: 'https://youtube.com',
      highlight: 'ภาพชุดข่าวจริงและฟุตเทจการตรวจรับงานสร้างสะพานและถนนสายหลัก',
      mediaType: 'video'
    },
    {
      id: 'clip-1',
      title: 'เจาะลึกมาตรการความปลอดภัย อาคาร สตง. ทรุดตัว ล่าสุด!',
      creator: 'ศูนย์สื่อสารภาวะวิกฤต สตง.',
      views: '389K',
      duration: '02:05',
      thumbnail: '/src/assets/images/sai_building_inspection_1791689807795.jpg',
      linkUrl: 'https://youtube.com',
      highlight: 'ชี้แจงข้อเท็จจริงเพื่อความโปร่งใสแก่ประชาชน',
      mediaType: 'video'
    },
    {
      id: 'clip-2',
      title: 'เทคนิคดูป้ายโครงการก่อสร้างรัฐ รู้ทันทุจริตใน 3 ขั้นตอน',
      creator: 'PR - SAI Thailand Network',
      views: '410K',
      duration: '01:45',
      thumbnail: '/src/assets/images/sai_public_campaign_1791689820118.jpg',
      linkUrl: 'https://youtube.com',
      highlight: 'แชร์เป็นไวรัลในกลุ่มชุมชนและเครือข่ายธรรมาภิบาล',
      mediaType: 'short'
    },
    {
      id: 'clip-3',
      title: 'AI ตรวจสอบเส้นทางงบประมาณ สกัดกั้นการทุจริตแบบเรียลไทม์',
      creator: 'ฝ่ายพัฒนานวัตกรรมตรวจสอบดิจิทัล สตง.',
      views: '320K',
      duration: '02:18',
      thumbnail: '/src/assets/images/sai_audit_hero_1791689796943.jpg',
      linkUrl: 'https://youtube.com',
      highlight: 'ระบบ AI Data Analytics วิเคราะห์ความเสี่ยงงบประมาณแผ่นดิน',
      mediaType: 'video'
    }
  ],
  incidentTimeline: [
    {
      id: 'tl-1',
      date: '28 กันยายน 2569',
      time: '09:30 น.',
      phase: 'ตรวจพบความผิดปกติ',
      title: 'สัญญาณการทรุดตัวและสั่งการอพยพทันที',
      shortTitle: '2024 สัญญาณทรุดตัว',
      description: 'ทีมวิศวกรตรวจพบรอยแยกและการเคลื่อนตัวของแผ่นพื้นชั้นใต้ดิน ผู้บริหารสั่งอพยพเจ้าหน้าที่ตามแผนฉุกเฉินระดับ 1 ปลอดภัยครบ 100%',
      fullStatement: 'รายงานสรุปสถานการณ์ฉุกเฉิน ณ อาคารสำนักงานการตรวจเงินแผ่นดิน:\n\n1. ระบบ Sensor ตรวจจับการทรุดตัวของแผ่นพื้นชั้นใต้ดินด้านทิศตะวันออก แจ้งเตือนเมื่อ 09:30 น.\n2. ศูนย์บัญชาการเหตุการณ์สั่งอพยพเจ้าหน้าที่ทั้งหมดตามแผนเผชิญเหตุระดับ 1 สำเร็จภายใน 12 นาที ปลอดภัยครบ 100% ไม่มีผู้ได้รับบาดเจ็บ\n3. ระบบตัดกระแสไฟฟ้าและจ่ายก๊าซอัตโนมัติทำงานสมบูรณ์\n4. ประสานวิศวกรรมสถานแห่งประเทศไทย (วสท.) และกรมโยธาธิการฯ เข้าควบคุมพื้นที่ทันที',
      status: 'ตรวจสอบแล้ว',
      imageUrl: '/src/assets/images/sai_building_inspection_1791689807795.jpg',
      technicalDetails: 'ตรวจพบการทรุดตัวส่วนฐานรากย่อยประมาณ 3.2 ซม. โครงสร้างเสาหลักไม่พบการแตกร้าวฉับพลัน',
      mediaType: 'photo',
      referenceTitle: 'แถลงการณ์ สตง. ฉบับที่ 1/2569 เรื่อง มาตรการความปลอดภัยกรณีอาคารทรุดตัว',
      referenceUrl: 'https://pr-request-system.vercel.app',
      colorAccent: 'orange',
      icon: 'lightbulb'
    },
    {
      id: 'tl-2',
      date: '1 ตุลาคม 2569',
      time: '14:00 น.',
      phase: 'วิศวกรรม วสท.',
      title: 'วสท. และกรมโยธาธิการฯ เข้าตรวจวัด 3D Laser Scanning',
      shortTitle: '2025 วสท. ตรวจวัด 3D',
      description: 'วิศวกรผู้เชี่ยวชาญ วสท. ติดตั้ง Tiltmeter 24 จุด และทำ 3D Laser Scan ยืนยันโครงสร้างแกนกลางหลักมั่นคงแข็งแรง',
      fullStatement: 'ผลการตรวจวัดทางวิศวกรรมเชิงลึกโดยคณะผู้เชี่ยวชาญ วสท. ร่วมกับกรมโยธาธิการและผังเมือง:\n\n1. การติดตั้ง Tiltmeter และเซนเซอร์วัดความเอียง 24 จุดรอบอาคาร บันทึกข้อมูลเรียลไทม์ 24 ชม.\n2. ผลการทำ 3D Laser Scanning เปรียบเทียบกับแบบพิมพ์เขียวเดิม ยืนยันว่าโครงสร้างแกนกลางหลัก (Core Structure) ไม่มีการเอียงตัวเกินค่ามาตรฐานความปลอดภัยวิศวกรรม\n3. การตรวจสอบเสาเข็มเจาะลึก 45 เมตร (Sonic Logging Test) ไม่พบการหักหรือการเคลื่อนตัวรุนแรงในระดับฐานรากลึก',
      status: 'วิเคราะห์ข้อมูล',
      imageUrl: '/src/assets/images/sai_audit_hero_1791689796943.jpg',
      videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      mediaType: 'video',
      technicalDetails: 'ติดตั้ง Laser Extensometer ตรวจวัดระดับมิลลิเมตร ส่งตรงสู่ห้องควบคุม EOC ทุก 1 นาที',
      referenceTitle: 'รายงานผลการประเมินเบื้องต้น วสท. เลขที่ วสท.04/2569',
      referenceUrl: 'https://pr-request-system.vercel.app',
      colorAccent: 'amber',
      icon: 'building'
    },
    {
      id: 'tl-3',
      date: '5 ตุลาคม 2569',
      time: '11:00 น.',
      phase: 'มาตรการ BCP',
      title: 'เปิดศูนย์ปฏิบัติการสำรอง & Digital Audit 100%',
      shortTitle: '2026 Digital Audit 100%',
      description: 'สตง. ดำเนินแผน BCP ย้ายการปฏิบัติการสู่ระบบคลาวด์ Digital Audit งานตรวจสอบบัญชีแผ่นดินทั่วประเทศดำเนินต่อเนื่อง 100%',
      fullStatement: 'การขับเคลื่อนภารกิจตรวจเงินแผ่นดินภายใต้แผนความต่อเนื่องทางธุรกิจ (Business Continuity Plan - BCP):\n\n1. ระบบการตรวจสอบงบประมาณแผ่นดินดำเนินงานบนโครงสร้างพื้นฐานคลาวด์ความมั่นคงปลอดภัยสูง (Government Secure Cloud)\n2. ผู้ตรวจเงินแผ่นดินทั่วประเทศเข้าถึงระบบ MRV และ e-Audit ได้อย่างต่อเนื่อง ไม่มีเอกสารหรือข้อมูลราชการสูญหาย\n3. จัดตั้งศูนย์บริการประชาชนชั่วคราวและเปิดสายด่วน 1730 ตลอด 24 ชั่วโมง',
      status: 'ดำเนินการแล้ว',
      imageUrl: '/src/assets/images/sai_digital_innovation_1791689830942.jpg',
      mediaType: 'photo',
      technicalDetails: 'ระบบสำรองข้อมูลแบบ Multi-Region Backup อัตราความพร้อมใช้งาน (Uptime) อยู่ที่ 99.98%',
      referenceTitle: 'คำสั่งสำนักงานการตรวจเงินแผ่นดิน เรื่อง แผนปฏิบัติการความต่อเนื่องทางธุรกิจ (BCP)',
      referenceUrl: 'https://pr-request-system.vercel.app',
      colorAccent: 'teal',
      icon: 'handshake'
    },
    {
      id: 'tl-4',
      date: '10 ตุลาคม 2569',
      time: '10:00 น.',
      phase: 'งานเสริมฐานราก',
      title: 'เริ่มงานฉีดซีเมนต์เกราท์และเสาเข็มไมโครไพล์',
      shortTitle: '2027 เสริมฐานราก',
      description: 'เริ่มงานฉีดซีเมนต์เกราท์แรงดันสูงและติดตั้งเสาเข็มไมโครไพล์ค้ำยันเชิงป้องกัน อัตราการขยับตัว 7 วันล่าสุดคงที่ 0.00 มม.',
      fullStatement: 'มาตรการวิศวกรรมฟื้นฟูโครงสร้างระยะที่ 1 (Structural Stabilization Phase):\n\n1. การอัดฉีดสารผสมซีเมนต์เกราท์ความดันสูง (High-Pressure Compaction Grouting) ปรับปรุงสภาพชั้นดินรอบฐานราก\n2. การติดตั้งเสาเข็มไมโครไพล์เหล็กกล้ากำลังสูง (Steel Micro-piles) ถ่ายน้ำหนักลงสู่ชั้นทรายแน่น\n3. ค่าตรวจวัดอัตราการขยับตัวในรอบ 7 วันที่ผ่านมาคงที่ที่ 0.00 มม. (Zero Movement Rate)',
      status: 'กำลังปฏิบัติการ',
      imageUrl: '/src/assets/images/sai_public_campaign_1791689820118.jpg',
      mediaType: 'photo',
      technicalDetails: 'ฉีดซีเมนต์เกราท์ครอบคลุมพื้นที่ 850 ตร.ม. พร้อมติดตั้งหมุดวัดระดับความละเอียดสูง (Precision Benchmark)',
      referenceTitle: 'แผนผังมาตรการวิศวกรรมโครงสร้าง กรมโยธาธิการและผังเมือง',
      referenceUrl: 'https://pr-request-system.vercel.app',
      colorAccent: 'cyan',
      icon: 'target'
    },
    {
      id: 'tl-5',
      date: 'ปัจจุบัน (ตุลาคม 2569)',
      time: 'ล่าสุด',
      phase: 'แผนฟื้นฟูถาวร',
      title: 'แผนพัฒนาสู่อาคาร Smart & Resilient Green Building',
      shortTitle: '2028 สู่ Smart Green',
      description: 'ยกระดับอาคาร สตง. สู่มาตรฐานอาคารปลอดภัยอัจฉริยะ พร้อมระบบเฝ้าระวังด้วย AI และ IoT Sensor ตลอดอายุการใช้งาน',
      fullStatement: 'วิสัยทัศน์การฟื้นฟูและพัฒนาอาคารสำนักงานการตรวจเงินแผ่นดินสู่ความยั่งยืน:\n\n1. แผนการปรับปรุงโครงสร้างตามมาตรฐานอาคารเขียวและอาคารต้านทานภัยพิบัติระดับสากล\n2. ติดตั้งโครงข่าย IoT Structural Health Monitoring (SHM) แบบถาวรเชื่อมโยงกับ AI วิเคราะห์พฤติกรรมโครงสร้างเรียลไทม์\n3. สำนักประชาสัมพันธ์ฯ แถลงความคืบหน้าให้ประชาชนทราบอย่างโปร่งใสต่อเนื่อง',
      status: 'แผนระยะยาว',
      imageUrl: '/src/assets/images/sai_digital_network_1791693065277.jpg',
      mediaType: 'photo',
      technicalDetails: 'ระบบ SHM ผนวก AI อัลกอริทึมเตือนภัยล่วงหน้า รองรับแผ่นดินไหวขนาด 7.0 ริกเตอร์',
      referenceTitle: 'แผนแม่บทการพัฒนาโครงสร้างพื้นฐาน สตง. 2569-2573',
      referenceUrl: 'https://pr-request-system.vercel.app',
      colorAccent: 'emerald',
      icon: 'users'
    }
  ]
};

export default function App() {
  const { isClean } = useSiteTheme();
  const [hasHydratedLiveData, setHasHydratedLiveData] = useState<boolean>(() =>
    Boolean(getCachedAppDataSnapshot())
  );
  const [data, setData] = useState<AppData>(() => {
    const cached = getCachedAppDataSnapshot();
    return cached ? { ...initialData, ...cached } : initialData;
  });
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [firestoreQuotaExceeded, setFirestoreQuotaExceeded] = useState(false);
  const [isSyncingWorks, setIsSyncingWorks] = useState(false);
  const [remoteWorksTotal, setRemoteWorksTotal] = useState<number | null>(null);
  const [remoteWorksCounts, setRemoteWorksCounts] = useState<PublishedWorksCounts | null>(null);
  const [fullArchiveLoaded, setFullArchiveLoaded] = useState(false);
  const fullArchiveInFlightRef = useRef<Promise<void> | null>(null);
  const triggerPublicSyncRef = useRef<((forceRefresh?: boolean) => void) | null>(null);
  const dataRef = useRef<AppData>(data);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  const isChatbotEnabled = data.chatbotSettings?.enabled ?? true;
  // Default: icon button only (closed window) - user requested "เมื่อเปิดเวบขึ้นมาให้ส่วนของ AI Chatbot เป็น Icon ยังไม่ต้องเปิดหน้าต่างchat"
  const [isChatbotOpen, setIsChatbotOpen] = useState(false);

  // Sync chatbot enabled state: if disabled in settings, ensure chat window is closed
  useEffect(() => {
    if (data.chatbotSettings?.enabled === false) {
      setIsChatbotOpen(false);
    }
  }, [data.chatbotSettings?.enabled]);

  const [externalChatPrompt, setExternalChatPrompt] = useState<string | null>(null);
  const [loginToast, setLoginToast] = useState(false);
  const [isMediaPlaying, setIsMediaPlaying] = useState(false);
  const [isExecutiveDashboardOpen, setIsExecutiveDashboardOpen] = useState(false);
  const [isBureauModalOpen, setIsBureauModalOpen] = useState(false);
  const [adminInitialTab, setAdminInitialTab] = useState<'summaries' | 'groupWorks'>('summaries');

  // Check URL hash for direct links to dashboard (#dashboard, #analytics, #stats) or bureau structure (#org-structure, #bureau-structure)
  useEffect(() => {
    const checkHash = () => {
      if (typeof window === 'undefined') return;
      const hash = window.location.hash.toLowerCase();
      const search = window.location.search.toLowerCase();
      if (
        hash === '#org-structure' ||
        hash === '#bureau-structure' ||
        search.includes('view=structure')
      ) {
        setIsBureauModalOpen(true);
      }
      if (
        hash === '#dashboard' ||
        hash === '#analytics' ||
        hash === '#stats' ||
        search.includes('view=dashboard') ||
        search.includes('view=analytics')
      ) {
        if (isAdminLoggedIn) {
          setIsExecutiveDashboardOpen(true);
        } else {
          // Users who are not admin will NOT see or access this function
          window.history.pushState(null, '', window.location.pathname);
          setIsExecutiveDashboardOpen(false);
        }
      }
    };

    checkHash();
    window.addEventListener('hashchange', checkHash);
    return () => window.removeEventListener('hashchange', checkHash);
  }, [isAdminLoggedIn]);

  const handleOpenBureauStructure = () => {
    setIsBureauModalOpen(true);
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', '#org-structure');
    }
  };

  const handleCloseBureauStructure = () => {
    setIsBureauModalOpen(false);
    if (typeof window !== 'undefined') {
      const hash = window.location.hash.toLowerCase();
      if (hash === '#org-structure' || hash === '#bureau-structure') {
        window.history.pushState(null, '', window.location.pathname);
      }
    }
  };

  const handleCloseExecutiveDashboard = () => {
    setIsExecutiveDashboardOpen(false);
    if (typeof window !== 'undefined') {
      const hash = window.location.hash.toLowerCase();
      if (hash === '#dashboard' || hash === '#analytics' || hash === '#stats') {
        window.history.pushState(null, '', window.location.pathname);
      }
    }
  };

  // Ensure page always opens at the very top on initial visit unless a specific section hash is provided
  useEffect(() => {
    if (typeof window !== 'undefined' && !window.location.hash) {
      if ('scrollRestoration' in window.history) {
        window.history.scrollRestoration = 'manual';
      }
      window.scrollTo(0, 0);
    }
  }, []);

  // Initialize and synchronize public collections with Firebase Firestore
  // Uses 1-doc revision check (settings/mockup_version) + localStorage cache to minimize daily read units.
  useEffect(() => {
    let isDisposed = false;
    let lastSyncTime = Date.now();
    let hasReceivedLiveData = false;
    let hasAppliedCacheSnapshot = Boolean(getCachedAppDataSnapshot());

    const applyUpdate = (
      partial: Partial<AppData>,
      options?: {
        revision?: string;
        skipCacheSave?: boolean;
        complete?: boolean;
        coverReady?: boolean;
        counts?: PublishedWorksCounts | null;
      }
    ) => {
      if (isDisposed || Object.keys(partial).length === 0) return;
      setHasHydratedLiveData(true);
      setData((prev) => {
        const next = { ...prev, ...partial };
        if (!options?.skipCacheSave) {
          saveCachedAppDataSnapshot(next, options?.revision, {
            complete: options?.complete,
            coverReady: options?.coverReady,
            counts: options?.counts,
          });
        }
        return next;
      });
    };

    // Fast asynchronous IndexedDB hydration for cached cover or full archive snapshots
    if (!hasAppliedCacheSnapshot) {
      void loadCachedAppDataSnapshotAsync().then((idbCached) => {
        if (isDisposed || hasReceivedLiveData || !idbCached) return;
        hasAppliedCacheSnapshot = true;
        if (Array.isArray(idbCached.publishedWorks) && idbCached.publishedWorks.length > 500) {
          setFullArchiveLoaded(true);
        }
        applyUpdate(idbCached, { skipCacheSave: true });
      });
    }

    const runPublicSync = (forceRefresh = false) => {
      if (!isDisposed) {
        setIsSyncingWorks(true);
      }
      return fetchLatestPublicAppDataWithStatus({
        forceRefresh,
        onWorksProgress: (coverWorks, done) => {
          if (isDisposed || coverWorks.length === 0) return;
          hasReceivedLiveData = true;
          setData((prev) => {
            if (prev.publishedWorks.length > coverWorks.length && !forceRefresh) {
              return prev;
            }
            return { ...prev, publishedWorks: coverWorks };
          });
          setHasHydratedLiveData(true);
          if (done) {
            setIsSyncingWorks(false);
          }
        },
      })
        .then((res) => {
          if (isDisposed) return;
          setIsSyncingWorks(false);
          setFirestoreQuotaExceeded(res.quotaExceeded);
          if (typeof res.remoteWorksCount === 'number') {
            setRemoteWorksTotal(res.remoteWorksCount);
          }
          if (res.worksCounts) {
            setRemoteWorksCounts(res.worksCounts);
          }
          if (res.worksComplete) {
            setFullArchiveLoaded(true);
          }
          if (res.fromCacheRevision) {
            if (!hasAppliedCacheSnapshot && !hasReceivedLiveData && Object.keys(res.data).length > 0) {
              hasAppliedCacheSnapshot = true;
              applyUpdate(res.data, { skipCacheSave: true });
            } else {
              setHasHydratedLiveData(true);
            }
            return;
          }
          if (Object.keys(res.data).length > 0) {
            hasReceivedLiveData = true;
            applyUpdate(res.data, {
              revision: res.revision,
              skipCacheSave: !res.coverReady && !res.worksComplete && res.quotaExceeded,
              complete: Boolean(res.worksComplete),
              coverReady: Boolean(res.coverReady),
              counts: res.worksCounts ?? null,
            });
          } else if (res.quotaExceeded) {
            setHasHydratedLiveData(true);
          }
        })
        .catch(() => {
          if (!isDisposed) setIsSyncingWorks(false);
        });
    };

    triggerPublicSyncRef.current = (forceRefresh = false) => {
      void runPublicSync(forceRefresh);
    };

    // Safety fallback if visitor is completely offline on very first visit
    const offlineFallbackTimer = window.setTimeout(() => {
      if (!isDisposed) {
        setHasHydratedLiveData(true);
      }
    }, 3500);

    // 1. Immediate parallel Cover-First REST fetch (~140 docs + real counts)
    void runPublicSync(false);

    // 2. Lightweight 1-doc sentinel re-check when user switches back to tab or regains network
    const handleRevalidate = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      const now = Date.now();
      if (now - lastSyncTime < 30_000) return;
      lastSyncTime = now;
      void runPublicSync(false);
    };

    window.addEventListener('visibilitychange', handleRevalidate);
    window.addEventListener('online', handleRevalidate);

    // 3. Defer non-blocking analytics logging slightly so initial Firestore content fetch gets full priority
    recordVisitorVisit();
    const logTimer = window.setTimeout(() => {
      if (!isDisposed) {
        logVisitorAction('visit_site', 'home');
      }
    }, 1200);

    return () => {
      isDisposed = true;
      window.clearTimeout(offlineFallbackTimer);
      window.clearTimeout(logTimer);
      window.removeEventListener('visibilitychange', handleRevalidate);
      window.removeEventListener('online', handleRevalidate);
    };
  }, []);

  // Pre-warm and pre-decode site images once live data hydrates so scrolling up/down is instantaneous
  const prewarmedImageUrlsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!hasHydratedLiveData || typeof window === 'undefined') return;

    const candidates: string[] = [];
    for (const s of data.heroStories || []) {
      if (s.imageUrl) candidates.push(s.imageUrl);
    }
    for (const c of data.viralClips || []) {
      if (c.thumbnail) candidates.push(c.thumbnail);
    }
    for (const w of data.publishedWorks || []) {
      if (w.imageUrl) candidates.push(w.imageUrl);
    }
    for (const t of data.incidentTimeline || []) {
      if (t.imageUrl) candidates.push(t.imageUrl);
    }

    const toPrewarm = candidates
      .filter((url) => typeof url === 'string' && url.length > 0 && !url.startsWith('data:') && !prewarmedImageUrlsRef.current.has(url))
      .slice(0, 32);

    if (toPrewarm.length === 0) return;

    const timerId = window.setTimeout(() => {
      toPrewarm.forEach((url) => {
        prewarmedImageUrlsRef.current.add(url);
        const img = new Image();
        img.referrerPolicy = 'no-referrer';
        img.decoding = 'async';
        img.src = url;
        if (typeof img.decode === 'function') {
          img.decode().catch(() => null);
        }
      });
    }, 120);

    return () => window.clearTimeout(timerId);
  }, [
    hasHydratedLiveData,
    data.heroStories,
    data.viralClips,
    data.publishedWorks,
    data.incidentTimeline,
  ]);

  // Watch Firebase Google Authentication state & Admin session verification
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      const email = user?.email?.trim().toLowerCase() || '';
      const verifiedEmail =
        typeof window !== 'undefined' ? window.sessionStorage.getItem(ADMIN_VERIFIED_SESSION_KEY) : null;

      if (user && isAuthorizedAdminEmail(email)) {
        // Seed Firestore if still unseeded now that an authorized admin is signed in
        seedFirestoreIfEmpty(initialData);

        if (verifiedEmail === email) {
          setIsAdminLoggedIn(true);
          setAdminEmail(email);
        } else {
          setIsAdminLoggedIn(false);
          setAdminEmail(null);
        }
      } else {
        setIsAdminLoggedIn(false);
        setAdminEmail(null);
        setIsAdminPanelOpen(false);
        setIsExecutiveDashboardOpen(false);
      }
    });

    return () => {
      unsubAuth();
    };
  }, []);

  // Subscribe to live Firestore updates ONLY while an authorized Admin session is active
  // (prevents anonymous public visitors from multiplying collection read units via open listeners)
  useEffect(() => {
    if (!isAdminLoggedIn || !adminEmail || !isAuthorizedAdminEmail(adminEmail)) return;
    const currentEmail = auth.currentUser?.email?.trim().toLowerCase() || '';
    if (currentEmail !== adminEmail) return;

    const unsubPublicForAdmin = subscribeToAppData((partial) => {
      setHasHydratedLiveData(true);
      if (Array.isArray(partial.publishedWorks) && partial.publishedWorks.length > 0) {
        setFullArchiveLoaded(true);
        setRemoteWorksTotal((prev) =>
          prev === null ? partial.publishedWorks!.length : Math.max(prev, partial.publishedWorks!.length)
        );
      }
      setData((prev) => {
        const next = { ...prev, ...partial };
        saveCachedAppDataSnapshot(next);
        return next;
      });
    });

    const unsubAdminData = subscribeToAdminData((partial) => {
      setData((prev) => ({ ...prev, ...partial }));
    });
    return () => {
      unsubPublicForAdmin();
      unsubAdminData();
    };
  }, [isAdminLoggedIn, adminEmail]);

  const handleLoadFullArchive = (forceRefresh = false) => {
    if (fullArchiveLoaded && !forceRefresh) return;
    if (fullArchiveInFlightRef.current) return;
    setIsSyncingWorks(true);
    setFirestoreQuotaExceeded(false);

    const task = fetchFullPublishedWorksArchive({
      forceRefresh,
      currentAppData: dataRef.current,
      onProgress: (works) => {
        if (works.length > 0) {
          setData((prev) => {
            if (works.length < prev.publishedWorks.length && !forceRefresh) return prev;
            return { ...prev, publishedWorks: works };
          });
        }
      },
    })
      .then((res) => {
        setFirestoreQuotaExceeded(res.quotaExceeded);
        if (typeof res.remoteTotal === 'number') {
          setRemoteWorksTotal(res.remoteTotal);
        }
        if (res.items.length > 0) {
          setData((prev) => {
            if (res.items.length < prev.publishedWorks.length && !forceRefresh) return prev;
            return { ...prev, publishedWorks: res.items };
          });
        }
        if (res.complete) {
          setFullArchiveLoaded(true);
        }
      })
      .finally(() => {
        setIsSyncingWorks(false);
        fullArchiveInFlightRef.current = null;
      });

    fullArchiveInFlightRef.current = task;
  };

  const handleUpdateData = async (
    newData: AppData,
    options?: { skipFirestoreSync?: boolean }
  ) => {
    setData(newData);

    // 1. Save directly to Firebase Firestore unless caller already performed atomic doc write/delete
    if (!options?.skipFirestoreSync) {
      await syncAllDataToFirestore(newData);
    }

    // 2. Best-effort sync to local Express backend API (ignored gracefully on Cloudflare Pages)
    fetch('/api/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newData),
    }).catch(() => null);
  };

  // Optimistic local state update when adding/editing group work directly inside BureauStructureModal
  const handleGroupWorkSaved = (savedItem: GroupWorkItem) => {
    setData((prev) => {
      const currentList = prev.groupWorks || [];
      const exists = currentList.some((item) => item.id === savedItem.id);
      const nextList = exists
        ? currentList.map((item) => (item.id === savedItem.id ? savedItem : item))
        : [savedItem, ...currentList];
      return { ...prev, groupWorks: nextList };
    });
  };

  // Triggered after holding biometric fingerprint button for 3 seconds
  const handleBiometricSuccess = () => {
    const currentEmail = auth.currentUser?.email?.trim().toLowerCase() || '';
    const verifiedEmail =
      typeof window !== 'undefined' ? window.sessionStorage.getItem(ADMIN_VERIFIED_SESSION_KEY) : null;

    if (
      currentEmail &&
      isAuthorizedAdminEmail(currentEmail) &&
      (verifiedEmail === currentEmail || isPasscodeExemptAdminEmail(currentEmail))
    ) {
      if (typeof window !== 'undefined') {
        window.sessionStorage.setItem(ADMIN_VERIFIED_SESSION_KEY, currentEmail);
      }
      setIsAdminLoggedIn(true);
      setAdminEmail(currentEmail);
      setAdminInitialTab('summaries');
      setIsAdminPanelOpen(true);
      setLoginToast(true);
      setTimeout(() => setLoginToast(false), 4000);
      return;
    }

    // Open Admin Google Account Authentication Modal
    setIsAuthModalOpen(true);
  };

  const handleAuthSuccess = (email: string) => {
    const normalized = email.trim().toLowerCase();
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(ADMIN_VERIFIED_SESSION_KEY, normalized);
    }
    setAdminEmail(normalized);
    setIsAdminLoggedIn(true);
    setIsAuthModalOpen(false);
    setAdminInitialTab('summaries');
    setIsAdminPanelOpen(true);
    setLoginToast(true);
    setTimeout(() => {
      setLoginToast(false);
    }, 4000);
  };

  const handleLogout = async () => {
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(ADMIN_VERIFIED_SESSION_KEY);
    }
    setIsAdminLoggedIn(false);
    setAdminEmail(null);
    setIsAdminPanelOpen(false);
    setIsExecutiveDashboardOpen(false);
    await signOutAdmin().catch(() => null);
  };

  const handleScrollToTimeline = () => {
    const el = document.getElementById('incident-timeline');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleAskAi = (promptText: string) => {
    if (!isChatbotEnabled) return;
    setExternalChatPrompt(promptText);
    setIsChatbotOpen(true);
  };

  return (
    <div
      className={`relative min-h-screen overflow-x-clip transition-colors duration-300 ${
        isClean
          ? 'bg-[#faf7f0] text-slate-900 selection:bg-amber-200 selection:text-slate-900'
          : 'bg-[#020717] text-slate-100 selection:bg-amber-500/30 selection:text-amber-200'
      }`}
    >
      {/* Royal Luxury Ambient Light Orbs (Only in Royal Navy Dark Mode) */}
      {!isClean && (
        <div
          className="fixed inset-0 pointer-events-none z-0 overflow-hidden transform-gpu"
          style={{
            contain: 'strict',
            backgroundImage: [
              'radial-gradient(650px 550px at 32% 6%, rgba(245, 158, 11, 0.12), transparent 72%)',
              'radial-gradient(620px 520px at 5% 32%, rgba(217, 119, 6, 0.1), transparent 72%)',
              'radial-gradient(540px 480px at 94% 40%, rgba(29, 78, 216, 0.15), transparent 72%)',
              'radial-gradient(680px 540px at 42% 58%, rgba(67, 56, 202, 0.14), transparent 72%)',
              'radial-gradient(580px 480px at 92% 76%, rgba(245, 158, 11, 0.1), transparent 72%)',
              'radial-gradient(680px 500px at 14% 94%, rgba(30, 64, 175, 0.14), transparent 72%)',
            ].join(', '),
          }}
          aria-hidden="true"
        />
      )}

      {/* Ambient Architectural Background */}
      <ThreeCanvas />

      {/* Main Content Layer */}
      <div className="relative z-10 flex flex-col min-h-screen">
        <Navbar
          isAdminLoggedIn={isAdminLoggedIn}
          onOpenAdminPanel={() => {
            setAdminInitialTab('summaries');
            setIsAdminPanelOpen(true);
          }}
          onBiometricSuccess={handleBiometricSuccess}
          onOpenBureauStructure={handleOpenBureauStructure}
          searchData={data}
        />

        {/* Successful Biometric + Google Admin Login Toast Notification */}
        {loginToast && (
          <div
            className={`fixed top-20 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl border text-sm shadow-2xl animate-fadeIn ${
              isClean
                ? 'bg-gradient-to-br from-white via-[#fcf8ee] to-[#f7efdb] border-[#d4af37]/75 text-slate-900 shadow-[0_12px_32px_rgba(161,118,22,0.18)]'
                : 'bg-[#06153d] border-cyan-500/50 text-cyan-300 shadow-cyan-500/20'
            }`}
          >
            <ShieldCheck className={`w-5 h-5 shrink-0 ${isClean ? 'text-[#8a5d00]' : 'text-cyan-400'}`} />
            <div>
              <span className={`font-bold block ${isClean ? 'text-slate-900' : 'text-white'}`}>
                ยืนยันตัวตนผู้ดูแลระบบสำเร็จ
              </span>
              <span className={`text-xs font-mono ${isClean ? 'text-[#8a5d00]' : 'text-cyan-400'}`}>
                เข้าสู่ระบบ: {adminEmail || 'ผู้ดูแลระบบ สตง.'}
              </span>
            </div>
          </div>
        )}

        <main className="flex-1">
          {firestoreQuotaExceeded && data.publishedWorks.length <= initialData.publishedWorks.length && (
            <div className="w-full max-w-[1920px] px-3 sm:px-6 lg:px-8 mx-auto pt-3">
              <div
                role="status"
                className={`flex items-start gap-3 px-4 py-3 rounded-xl border text-xs sm:text-sm shadow-sm ${
                  isClean
                    ? 'bg-amber-50 border-amber-400/70 text-amber-950'
                    : 'bg-amber-950/60 border-amber-400/50 text-amber-100'
                }`}
              >
                <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold">
                    ฐานข้อมูลใช้งานโควตาการอ่านฟรีรายวันครบกำหนดชั่วคราว (ข้อมูลที่อัปเดตทั้งหมดยังคงปลอดภัยในระบบ)
                  </p>
                  <p className="opacity-90 leading-relaxed">
                    ระบบจะรีเซ็ตโควตาการอ่านใหม่โดยอัตโนมัติในรอบวันถัดไป (หลัง 00:00 น. เวลา Pacific / ประมาณ 15:00 น. เวลาไทย) ขณะนี้หน้าเว็บจึงแสดงข้อมูลสำรองชั่วคราว
                  </p>
                </div>
              </div>
            </div>
          )}
          {!hasHydratedLiveData ? (
            <div className="w-full py-3 sm:py-4 space-y-4 animate-pulse">
              <div
                className={`h-10 w-full border-y ${
                  isClean ? 'bg-[#fcf7ea]/90 border-[#d4af37]/40' : 'bg-[#071842]/80 border-amber-400/25'
                }`}
              />
              <div
                className={`w-full h-[260px] sm:h-[340px] lg:h-[440px] border-y ${
                  isClean
                    ? 'bg-gradient-to-r from-[#fffdf8] via-[#f8efd9] to-[#fffdf8] border-[#d4af37]/45'
                    : 'bg-gradient-to-r from-[#061539] via-[#0a2159] to-[#061539] border-amber-400/30'
                }`}
              />
              <div className="w-full max-w-[1920px] px-3 sm:px-6 lg:px-8 mx-auto grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                {[0, 1, 2, 3].map((slot) => (
                  <div
                    key={slot}
                    className={`aspect-video rounded-2xl border ${
                      isClean
                        ? 'bg-[#fcf7ea]/85 border-[#d4af37]/35'
                        : 'bg-[#081a44]/85 border-amber-400/20'
                    }`}
                  />
                ))}
              </div>
            </div>
          ) : (
            <>
              {/* 1. Hero Carousel (Highlight ภาพข่าวหมุน) & 2. วิดีโอคลิปไวรัล (ติดๆ กัน) พร้อมแถบประกาศวิ่ง Marquee Ticker */}
              <HeroSection
                stories={data.heroStories || []}
                clips={data.viralClips || []}
                marqueeTicker={data.marqueeTicker || defaultMarqueeTicker}
                onPlayingChange={setIsMediaPlaying}
              />

              {/* 3. ศูนย์ข้อมูลสถานการณ์ฉุกเฉินและวิศวกรรมโครงสร้าง สตง. (ขึ้นมาต่อจากส่วนคลิปไวรัล) */}
              <BuildingIncidentSection
                timeline={data.incidentTimeline}
                onAskAiAboutIncident={() =>
                  handleAskAi('ช่วยสรุปข้อเท็จจริงและมาตรการความปลอดภัยจากเหตุการณ์อาคาร สตง. ทรุดตัว')
                }
              />

              {/* 4. คลังสื่อดิจิทัล & วารสาร */}
              <PublishedWorksSection
                works={data.publishedWorks}
                isSyncing={isSyncingWorks}
                remoteTotal={remoteWorksTotal}
                remoteCounts={remoteWorksCounts}
                fullArchiveLoaded={fullArchiveLoaded}
                quotaInterrupted={
                  firestoreQuotaExceeded &&
                  (remoteWorksTotal === null || data.publishedWorks.length < remoteWorksTotal)
                }
                onLoadFullArchive={() => handleLoadFullArchive(false)}
                onRetryLoad={() => {
                  if (data.publishedWorks.length > 30) {
                    handleLoadFullArchive(true);
                  } else {
                    triggerPublicSyncRef.current?.(true);
                  }
                }}
              />

              {/* 6. ข้อมูล e-Audit */}
              <PublicInterestSection />
            </>
          )}

          {/* Quick End CTA Strip: รู้จัก 4 กลุ่มงานของเรา */}
          <section
            className={`w-full py-10 transition-colors ${
              isClean
                ? 'bg-gradient-to-b from-[#edf4f0] via-[#f6f5ee] to-[#faf7f0] border-t border-[#d4af37]/25'
                : 'bg-gradient-to-b from-[#02091a]/85 to-[#020717]/90 border-t border-white/10'
            }`}
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div
                className={`relative rounded-2xl border-2 px-5 py-4 sm:px-7 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 overflow-hidden transition-colors ${
                  isClean
                    ? 'bg-gradient-to-r from-white via-[#fcf7ea] to-[#f6e8c3] border-[#d4af37]/70 shadow-[0_12px_32px_rgba(161,118,22,0.12)]'
                    : 'bg-gradient-to-r from-[#071946]/95 via-[#0a2159]/95 to-[#061539]/95 border-amber-400/35 shadow-[0_12px_36px_rgba(2,10,31,0.7)]'
                }`}
              >
                {isClean && (
                  <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#a67c00] via-[#f1d57e] to-[#a67c00] pointer-events-none" />
                )}
                <div className="flex items-start sm:items-center gap-3.5">
                  <div
                    className={`w-11 h-11 rounded-xl border-2 flex items-center justify-center shrink-0 ${
                      isClean
                        ? 'bg-gradient-to-br from-[#fff6d6] to-[#f4dc94] border-[#d4af37]/75 text-[#8a5d00] shadow-sm'
                        : 'bg-amber-400/15 border-amber-400/40 text-amber-300'
                    }`}
                  >
                    <Network className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className={`text-base sm:text-lg font-extrabold ${isClean ? 'text-slate-900' : 'text-white'}`}>
                      รู้จัก 4 กลุ่มงานของเรา · สำนักประชาสัมพันธ์และสื่อสารองค์กร
                    </h3>
                    <p className={`text-xs sm:text-sm font-medium mt-0.5 ${isClean ? 'text-slate-700' : 'text-slate-300'}`}>
                      ดูแผนผังโครงสร้างภายในและบทบาทภารกิจหลักของแต่ละกลุ่มงานแบบเต็มจอ
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleOpenBureauStructure}
                  className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-extrabold shadow-lg transition-all cursor-pointer shrink-0 ${
                    isClean
                      ? 'bg-gradient-to-r from-[#d4af37] via-[#e7c55c] to-[#c5961b] hover:brightness-105 text-slate-950 border border-[#b8860b] shadow-[0_6px_18px_rgba(184,134,11,0.22)]'
                      : 'bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-slate-950 shadow-amber-500/20'
                  }`}
                >
                  <span>เปิดดูโครงสร้างและภารกิจ</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </section>
        </main>

        <Footer />

        {/* Google Account + Passcode Admin Authentication Modal (Lazy-loaded on demand) */}
        {isAuthModalOpen && (
          <Suspense fallback={null}>
            <AdminAuthModal
              isOpen={isAuthModalOpen}
              onClose={() => setIsAuthModalOpen(false)}
              onAuthSuccess={handleAuthSuccess}
            />
          </Suspense>
        )}

        {/* Full Admin Management Dashboard (Strictly Admin Only) */}
        {isAdminLoggedIn && isAdminPanelOpen && (
          <Suspense fallback={null}>
            <AdminPanel
              isOpen={isAdminLoggedIn && isAdminPanelOpen}
              onClose={() => setIsAdminPanelOpen(false)}
              data={data}
              onUpdateData={handleUpdateData}
              onLogout={handleLogout}
              initialTab={adminInitialTab}
            />
          </Suspense>
        )}

        {/* Full-Screen Bureau Structure & Group Works Modal (Lazy-loaded on demand) */}
        {isBureauModalOpen && (
          <Suspense fallback={null}>
            <BureauStructureModal
              isOpen={isBureauModalOpen}
              onClose={handleCloseBureauStructure}
              data={data}
              isAdminLoggedIn={isAdminLoggedIn}
              onOpenAdminGroupWorks={() => {
                setAdminInitialTab('groupWorks');
                setIsAdminPanelOpen(true);
              }}
              onGroupWorkSaved={handleGroupWorkSaved}
            />
          </Suspense>
        )}

        {/* Floating Compact AI Chatbot Widget (Lazy-loaded after initial Hero paint) */}
        {isChatbotEnabled && (
          <Suspense fallback={null}>
            <AIChatbotWidget
              isOpen={isChatbotOpen}
              onToggle={() => setIsChatbotOpen(!isChatbotOpen)}
              externalPrompt={externalChatPrompt}
              onClearExternalPrompt={() => setExternalChatPrompt(null)}
              welcomeMessage={data.chatbotSettings?.welcomeMessage}
              appData={data}
            />
          </Suspense>
        )}

        {/* Real-time Executive PR Analytics Dashboard (Lazy-loaded for Admin only) */}
        {isAdminLoggedIn && isExecutiveDashboardOpen && (
          <Suspense fallback={null}>
            <ExecutiveDashboardModal
              isOpen={isExecutiveDashboardOpen}
              onClose={handleCloseExecutiveDashboard}
            />
          </Suspense>
        )}
      </div>
    </div>
  );
}
