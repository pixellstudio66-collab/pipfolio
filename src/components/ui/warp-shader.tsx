import { Warp } from "@paper-design/shaders-react"

export function WarpShader() {
  return (
    <div className="absolute inset-0">
      <Warp
        style={{ height: "100%", width: "100%" }}
        proportion={0.45}
        softness={1.2}
        distortion={0.3}
        swirl={0.6}
        swirlIterations={12}
        shape="checks"
        shapeScale={0.08}
        scale={1}
        rotation={0}
        speed={0.8}
        colors={[
          "hsl(0, 0%, 3%)",      // Near black
          "hsl(0, 0%, 8%)",      // Very dark gray
          "hsl(0, 0%, 12%)",     // Dark gray
          "hsl(0, 0%, 6%)"       // Charcoal
        ]}
      />
    </div>
  )
}
