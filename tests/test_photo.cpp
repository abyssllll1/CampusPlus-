// Photo helpers: base64 decoding and image type detection.
#include <gtest/gtest.h>

#include "photo.hpp"

static std::string text(const std::optional<photo::Bytes>& b) { return b ? std::string(b->begin(), b->end()) : "(invalid)"; }

TEST(Photo, DecodesBase64) {
    EXPECT_EQ(text(photo::decode_base64("")), "");
    EXPECT_EQ(text(photo::decode_base64("TQ==")), "M");
    EXPECT_EQ(text(photo::decode_base64("TWE=")), "Ma");
    EXPECT_EQ(text(photo::decode_base64("TWFu")), "Man");
    EXPECT_EQ(text(photo::decode_base64("data:image/png;base64,TWFu")), "Man");
    EXPECT_EQ(*photo::decode_base64("+/8A"), (photo::Bytes{0xFB, 0xFF, 0x00}));
}

TEST(Photo, RejectsMalformedBase64) {
    EXPECT_FALSE(photo::decode_base64("TWF"));
    EXPECT_FALSE(photo::decode_base64("TW*u"));
    EXPECT_FALSE(photo::decode_base64("T==="));
    EXPECT_FALSE(photo::decode_base64("data:image/png;base64"));
}

TEST(Photo, DetectsTypeFromContent) {
    EXPECT_EQ(photo::image_type({0xFF, 0xD8, 0xFF, 0xE0}), "image/jpeg");
    EXPECT_EQ(photo::image_type({0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n'}), "image/png");
    EXPECT_EQ(photo::image_type({'R', 'I', 'F', 'F', 1, 2, 3, 4, 'W', 'E', 'B', 'P'}), "image/webp");
    EXPECT_EQ(photo::image_type({'<', 's', 'v', 'g', '>'}), "");
    EXPECT_EQ(photo::image_type({}), "");
}
