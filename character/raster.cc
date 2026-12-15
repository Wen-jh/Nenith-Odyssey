// Orthographic triangle rasterizer for baking transparent sprites from Blender meshes.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <vector>

extern "C" void raster(int width, int height, const float* points, const float* normals,
                       const int* triangles, const uint8_t* colors, int count, uint8_t* rgba) {
    std::vector<float> depth(width * height, -1.0e8f);
    for (int face = 0; face < count; ++face) {
        const int* indices = triangles + face * 3;
        const float* a = points + indices[0] * 3;
        const float* b = points + indices[1] * 3;
        const float* c = points + indices[2] * 3;
        const float denom = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
        if (std::abs(denom) < 1e-5f) continue;
        const int left = std::max(0, int(std::floor(std::min({a[0], b[0], c[0]}))));
        const int top = std::max(0, int(std::floor(std::min({a[1], b[1], c[1]}))));
        const int right = std::min(width - 1, int(std::ceil(std::max({a[0], b[0], c[0]}))));
        const int bottom = std::min(height - 1, int(std::ceil(std::max({a[1], b[1], c[1]}))));
        const uint8_t* color = colors + face * 3;
        const float* na = normals + indices[0] * 3;
        const float* nb = normals + indices[1] * 3;
        const float* nc = normals + indices[2] * 3;
        for (int y = top; y <= bottom; ++y) {
            for (int x = left; x <= right; ++x) {
                const float u = ((b[1]-c[1])*(x+.5f-c[0]) + (c[0]-b[0])*(y+.5f-c[1])) / denom;
                const float v = ((c[1]-a[1])*(x+.5f-c[0]) + (a[0]-c[0])*(y+.5f-c[1])) / denom;
                const float w = 1-u-v;
                if (u < -.0001f || v < -.0001f || w < -.0001f) continue;
                const float z = u*a[2] + v*b[2] + w*c[2];
                const int pixel = y*width+x;
                if (z <= depth[pixel]) continue;
                depth[pixel] = z;
                const float nx = u*na[0] + v*nb[0] + w*nc[0];
                const float ny = u*na[1] + v*nb[1] + w*nc[1];
                const float nz = u*na[2] + v*nb[2] + w*nc[2];
                const float key = std::max(0.f, -.42f*nx + .41f*ny + .74f*nz);
                const float fill = std::max(0.f, .61f*nx - .62f*ny + .39f*nz);
                const float light = .66f + .40f*key + .12f*fill;
                for (int k=0; k<3; ++k) {
                    const float bounce = (k==2 ? 15.f : k==1 ? 9.f : 5.f) * (1-key);
                    rgba[pixel*4+k] = uint8_t(std::min(255.f, color[k]*light+bounce));
                }
                rgba[pixel*4+3] = 255;
            }
        }
    }
}
