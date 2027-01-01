import generalGK from "./generalGKPack";
// Curated facts only. These are a dated, bundled snapshot, not live data.
// Keep records and their source URLs together when publishing a refreshed pack.
const checkedAt = "2026-12-28";
const tn = ["tamil nadu", "tamilnadu", "tn", "தமிழ்நாடு", "தமிழகம்"];
const india = ["india", "indian", "bharat", "இந்தியா"];
const tnCouncil = ["Tamil Nadu Government · Council of Ministers", "https://www.tn.gov.in/minister_list.php?back_type=cd_back"];
const president = ["President of India · President's Secretariat", "https://www.presidentofindia.gov.in/about-presidents-secretariat"];

function office(id, regions, roles, answer, source, standalone=[], extra=[]) {
  return {id,kind:"office",regions,roles,answer,source,checkedAt,standalone,extra};
}
function fact(id, regions, roles, answer, source, extra=[]) {
  return {id,kind:"fact",regions,roles,answer,source,checkedAt,standalone:[],extra};
}
const original = [
  office("tn-cm",tn,["cm","chief minister"],"**C. Joseph Vijay** is listed as the Chief Minister of Tamil Nadu.",
    ["Tamil Nadu Government · Chief Minister's Office","https://www.tn.gov.in/con_cmsc.php?back_type=cd_back&id=28"],[],
    ["தமிழ்நாட்டின் முதலமைச்சர் யார்","தமிழக முதல்வர் யார்","தமிழ்நாடு முதல்வர் யார்","தமிழ்நாட்டின் முதல்வர் யார்","தமிழ்நாடு முதலமைச்சர் யார்"]),
  office("tn-governor",tn,["governor"],"**Rajendra Vishwanath Arlekar** is listed as the Governor of Tamil Nadu.",
    ["Tamil Nadu Government · Governor","https://www.tn.gov.in/governor.php"],[],
    ["தமிழ்நாட்டின் ஆளுநர் யார்","தமிழக ஆளுநர் யார்"]),
  office("india-pm",india,["pm","prime minister"],"**Narendra Modi** is listed as the Prime Minister of India.",
    ["Prime Minister's Office · Prime Minister profile","https://www.pmindia.gov.in/en/pms-profile/"],[],
    ["இந்தியாவின் பிரதமர் யார்","இந்திய பிரதமர் யார்"]),
  office("india-president",india,["president"],"**Droupadi Murmu** is listed as the President of India.",president,[],
    ["இந்தியாவின் குடியரசுத் தலைவர் யார்","இந்திய ஜனாதிபதி யார்"]),
  office("india-vp",india,["vice president","vice-president","vp"],"**C. P. Radhakrishnan** is listed as the Vice President of India.",
    ["Vice President of India · Official website","https://vicepresidentofindia.nic.in/"],[],
    ["இந்தியாவின் துணை குடியரசுத் தலைவர் யார்","இந்திய துணை ஜனாதிபதி யார்"]),
  office("india-cji",india,["chief justice","chief justice of india","cji"],"**Justice Surya Kant** is listed as the Chief Justice of India.",
    ["Supreme Court of India · Chief Justice and judges","https://www.sci.gov.in/chief-justice-judges/"],["chief justice of india","cji"]),
  office("india-speaker",india,["lok sabha speaker","speaker of lok sabha","speaker of the lok sabha"],"**Om Birla** is listed as the Speaker of the Lok Sabha.",
    ["Digital Sansad · Lok Sabha Speaker","https://sansad.in/ls/about/speaker"],["lok sabha speaker","speaker of lok sabha","speaker of the lok sabha"]),
  office("india-home",india,["home minister","minister of home affairs","union home minister"],"**Amit Shah** is listed as India's Union Home Minister.",
    ["Ministry of Home Affairs · Home Minister profile","https://www.mha.gov.in/key-person/amit-shah"],["union home minister"]),
  office("tn-school-education",tn,["school education minister","minister for school education","minister of school education"],"**Rajmohan** is listed as Tamil Nadu's Minister for School Education.",tnCouncil),
  office("tn-higher-education",tn,["higher education minister","minister for higher education","minister of higher education"],"**P. Viswanathan** is listed as Tamil Nadu's Minister for Higher Education.",tnCouncil),
  office("tn-finance",tn,["finance minister","minister of finance","minister for finance"],"**Dr. N. Marie Wilson** is listed as Tamil Nadu's Minister for Finance, Planning and Development.",tnCouncil),
  fact("tn-capital",tn,["capital","capital city"],"**Chennai** is the capital of Tamil Nadu.",
    ["Greater Chennai Corporation · Chennai Climate Action Plan","https://tngcc.tn.gov.in/wp-content/uploads/2025/10/Chennai_Climate_Action_Plan_ENG_5d827c7dec_compressed.pdf#page=38"],
    ["தமிழ்நாட்டின் தலைநகரம் என்ன","தமிழக தலைநகரம் என்ன"]),
  fact("india-capital",india,["capital","capital city"],"**New Delhi** is the capital of India.",
    ["Embassy of India, Djibouti · India fact sheet","https://www.eoidjibouti.gov.in/page/fact-sheet-india/"],
    ["இந்தியாவின் தலைநகரம் என்ன","இந்திய தலைநகரம் என்ன"])
];

// Dedicated state/UT government sources consulted December 28, 2026.
// Records are snapshots, not live confirmation.
const chiefMinisters = `
Andhra Pradesh;andhra;andhrapradesh;ap|Nara Chandrababu Naidu|https://srikakulam.ap.gov.in/chief-minister-profile-cbn/
Arunachal Pradesh;arunachal|Pema Khandu|https://arunachalpradesh.gov.in/chief-minister.php
Assam|Himanta Biswa Sarma|https://parliamentaryaffairs.assam.gov.in/sites/default/files/public_utility/785166.13%20Appointment%20of%20Honble%20Chief%20Minister%20Assam%202026%20%281%29_1.pdf#page=1
Bihar|Samrat Choudhary|https://vidhansabha.bihar.gov.in/cm.html
Chhattisgarh;chattisgarh|Vishnu Deo Sai|https://gad.cg.gov.in/
Goa|Pramod Sawant|https://secretariat.goa.gov.in/cm
Gujarat|Bhupendra Patel|https://aiservices.gujarat.gov.in/
Haryana|Nayab Singh Saini|https://lokbhavan.haryana.gov.in/valedictory-session-of-samvidhan-pakhwada-conference-of-public-representatives-panchkula-2-november-2026/
Himachal Pradesh;himachal;hp|Sukhvinder Singh Sukhu|https://econstats.hp.gov.in/whos-who/
Jharkhand|Hemant Soren|https://cm.jharkhand.gov.in/
Karnataka;karnatak|D. K. Shivakumar|https://sevaone.karnataka.gov.in/
Keralam;kerala|V. D. Satheesan|https://gad.kerala.gov.in/en/chief-ministers
Madhya Pradesh;madhyapradesh;mp|Mohan Yadav|https://sws.invest.mp.gov.in/strapi/uploads/Madhya_Pradesh_FTA_Handbook_for_Exporters_04_Nov2026_v17_print_bb35d705b7.pdf#page=3
Maharashtra;maharastra|Devendra Fadnavis|https://maharashtra.gov.in/
Manipur|Yumnam Khemchand Singh|https://manipur.gov.in/chief-minister/
Meghalaya|Conrad Kongkal Sangma|https://www.meghalaya.gov.in/meghalaya/index.php/council-of-ministers/44311
Mizoram|Lalduhoma|https://dipr.mizoram.gov.in/post/chief-minister-hosts-breakfast-in-honour-of-salvation-army-general-and-wife
Nagaland|Neiphiu Rio|https://nagaland.gov.in/chief-ministers
Odisha;orissa|Mohan Charan Majhi|https://assembly.odisha.gov.in/Chiefminister.aspx
Punjab;punjab india;indian punjab|Bhagwant Mann|https://e-nigam.punjab.gov.in/LGContact/ContactUs
Rajasthan|Bhajan Lal Sharma|https://cmo.rajasthan.gov.in/pages/assembly-constituency/0
Sikkim|Prem Singh Tamang|https://www.sikkim.gov.in/mygovernment/whos-who/hcm-profile
Telangana;telengana;telangana state;telenghana;tg;ts|Anumula Revanth Reddy|https://www.telangana.gov.in/Government/chief-minister/
Tripura|Manik Saha|https://www.pib.gov.in/PressReleasePage.aspx?PRID=2347459&lang=1&reg=3
Uttar Pradesh;uttarpradesh;up|Yogi Adityanath|https://www.vidhanparishad.up.gov.in/chief-minister
Uttarakhand;uttaranchal|Pushkar Singh Dhami|https://cm.uk.gov.in/about-chief-minister/
West Bengal;westbengal;wb|Suvendu Adhikari|https://wb.gov.in/government-meet-the-chief-minister.aspx
Delhi;nct delhi;new delhi|Rekha Gupta|https://www.delhi.gov.in/cmo
Jammu and Kashmir;jammu & kashmir;jammu kashmir;j&k;jk|Omar Abdullah|https://www.jmc.jk.gov.in/people/governing-bodies
Puducherry;pondicherry|N. Rangasamy|https://www.py.gov.in/chief-minister
`;
const stateOffices=chiefMinisters.trim().split("\n").map(line=>{
  const [names,person,url]=line.split("|");
  const name=names.split(";")[0];
  return office(name.toLowerCase().replace(/[^a-z]+/g,"-")+"-cm",names.toLowerCase().split(";"),["cm","chief minister","chiefminister"],"**"+person+"** is listed as the Chief Minister of "+(name==="Punjab"?"Punjab (India)":name)+".",["Official source · "+name,url]);
});
export default [...original,...stateOffices,...generalGK];
