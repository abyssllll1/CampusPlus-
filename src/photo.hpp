// Photos attached to reports: decode what the browser sends and check that it really is an image.
#pragma once
#include <cstdint>
#include <optional>
#include <string>
#include <vector>

namespace photo {

using Bytes = std::vector<std::uint8_t>;

constexpr size_t MAX_BYTES = 3 * 1024 * 1024;   // one photo; the browser shrinks photos well below this
constexpr int MAX_PER_REPORT = 3;

struct Photo { std::string mime; Bytes data; };

// Standard base64, with or without a "data:image/...;base64," prefix. Returns nothing if the text is malformed.
inline std::optional<Bytes> decode_base64(const std::string& text) {
    size_t i = 0;
    if (text.rfind("data:", 0) == 0) {
        i = text.find(',');
        if (i == std::string::npos) return std::nullopt;
        ++i;
    }
    size_t end = text.size();
    if ((end - i) % 4 != 0) return std::nullopt;
    for (int pad = 0; pad < 2 && end > i && text[end - 1] == '='; ++pad) --end;
    Bytes out;
    out.reserve((end - i) * 3 / 4);
    std::uint32_t buffer = 0;
    int bits = 0;
    for (; i < end; ++i) {
        char c = text[i];
        int v = c >= 'A' && c <= 'Z' ? c - 'A' : c >= 'a' && c <= 'z' ? c - 'a' + 26 : c >= '0' && c <= '9' ? c - '0' + 52
              : c == '+' ? 62 : c == '/' ? 63 : -1;
        if (v < 0) return std::nullopt;
        buffer = (buffer << 6 | (std::uint32_t)v) & 0xFFFFFF;
        bits += 6;
        if (bits >= 8) { bits -= 8; out.push_back((std::uint8_t)(buffer >> bits)); }
    }
    return out;
}

// The type comes from the first bytes of the file, never from what the client claims. "" = not a supported image.
inline std::string image_type(const Bytes& b) {
    auto at = [&](size_t pos, const std::string& sig) {
        if (b.size() < pos + sig.size()) return false;
        for (size_t i = 0; i < sig.size(); ++i) if (b[pos + i] != (std::uint8_t)sig[i]) return false;
        return true;
    };
    if (at(0, "\xFF\xD8\xFF")) return "image/jpeg";
    if (at(0, "\x89PNG\r\n\x1A\n")) return "image/png";
    if (at(0, "RIFF") && at(8, "WEBP")) return "image/webp";
    return "";
}

}  // namespace photo
