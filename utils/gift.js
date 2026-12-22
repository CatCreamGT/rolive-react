'use strict';

const { safeUrl } = require('./profile');

function imageFromPicture(picture) {
  if (typeof picture === 'string') return safeUrl(picture);
  if (!picture || typeof picture !== 'object') return '';

  const direct = picture.url || picture.urlList || picture.url_list;
  if (typeof direct === 'string') return safeUrl(direct);
  if (Array.isArray(direct)) {
    for (const candidate of direct) {
      const found = safeUrl(candidate);
      if (found) return found;
    }
  }
  return '';
}

function giftImageOf(data) {
  if (!data || typeof data !== 'object') return '';

  const details = data.giftDetails || data.gift_details || data.gift || data.giftInfo || data.gift_info || {};
  const extended = data.extendedGiftInfo || data.extended_gift_info || {};
  const candidates = [
    data.giftPictureUrl,
    data.giftPictureURL,
    data.giftImageUrl,
    data.gift_image_url,
    giftImageOfPicture(details.giftImage),
    giftImageOfPicture(details.giftIcon),
    giftImageOfPicture(details.icon),
    giftImageOfPicture(data.giftIconImage),
    giftImageOfPicture(extended.giftImage),
    giftImageOfPicture(extended.icon),
  ];

  for (const candidate of candidates) {
    const found = safeUrl(candidate);
    if (found) return found;
  }
  return '';
}

function giftImageOfPicture(picture) {
  return imageFromPicture(picture);
}

module.exports = { giftImageOf, imageFromPicture };
