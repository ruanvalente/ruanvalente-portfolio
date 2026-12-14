import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { mountCopperStudy } from "./showcase-study-scene";

const mocks = vi.hoisted(() => ({
  render: vi.fn(),
  setSize: vi.fn(),
  setPixelRatio: vi.fn(),
  disposeRenderer: vi.fn(),
  releaseContext: vi.fn(),
  disposeGeometry: vi.fn(),
  disposeMaterial: vi.fn(),
}));

vi.mock("three", () => ({
  WebGLRenderer: class {
    render = mocks.render;
    setSize = mocks.setSize;
    setPixelRatio = mocks.setPixelRatio;
    dispose = mocks.disposeRenderer;
    forceContextLoss = mocks.releaseContext;
  },
  Scene: class {
    add() {}
  },
  OrthographicCamera: class {
    position = { z: 0 };
    updateProjectionMatrix() {}
  },
  TorusKnotGeometry: class {
    dispose = mocks.disposeGeometry;
  },
  MeshPhongMaterial: class {
    dispose = mocks.disposeMaterial;
  },
  Mesh: class {
    rotation = { set() {}, y: 0 };
  },
  DirectionalLight: class {
    position = { set() {} };
  },
  AmbientLight: class {},
}));

const disconnect = vi.fn();
let resize: () => void;

beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(draw: () => void) {
        resize = draw;
      }
      observe() {}
      disconnect = disconnect;
    }
  );
  vi.stubGlobal("devicePixelRatio", 3);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function fixture() {
  const host = document.createElement("div");
  Object.defineProperties(host, {
    clientWidth: { value: 400, writable: true },
    clientHeight: { value: 160 },
  });
  const canvas = document.createElement("canvas");
  const lost = vi.fn().mockReturnValue(false);
  const context = { isContextLost: lost } as unknown as WebGL2RenderingContext;
  const onLost = vi.fn();
  return { host, canvas, context, onLost, lost };
}

it("renders only on mount, resize or rotation and releases allocated resources", () => {
  const { host, canvas, context, onLost } = fixture();
  const model = mountCopperStudy(host, canvas, context, onLost);
  expect(host.firstChild).toBe(canvas);
  expect(mocks.render).toHaveBeenCalledOnce();
  expect(mocks.setPixelRatio).toHaveBeenCalledWith(1.5);
  expect(mocks.setSize).toHaveBeenCalledWith(400, 160, false);
  model.rotate();
  resize();
  expect(mocks.render).toHaveBeenCalledTimes(3);
  Object.defineProperty(host, "clientWidth", { value: 0 });
  resize();
  expect(mocks.render).toHaveBeenCalledTimes(3);
  model.dispose();
  expect(host.firstChild).toBeNull();
  expect(disconnect).toHaveBeenCalledOnce();
  expect(mocks.disposeGeometry).toHaveBeenCalledOnce();
  expect(mocks.disposeMaterial).toHaveBeenCalledOnce();
  expect(mocks.disposeRenderer).toHaveBeenCalledOnce();
  expect(mocks.releaseContext).toHaveBeenCalledOnce();
});

it("reports a context loss without trying to render or release it a second time", () => {
  const { host, canvas, context, onLost, lost } = fixture();
  const model = mountCopperStudy(host, canvas, context, onLost);
  lost.mockReturnValue(true);
  const event = new Event("webglcontextlost", { cancelable: true });
  canvas.dispatchEvent(event);
  expect(event.defaultPrevented).toBe(true);
  expect(onLost).toHaveBeenCalledOnce();
  resize();
  expect(mocks.render).toHaveBeenCalledOnce();
  model.dispose();
  expect(mocks.releaseContext).not.toHaveBeenCalled();
});

it("releases resources even when rendering the first frame throws", () => {
  const { host, canvas, context, onLost } = fixture();
  mocks.render.mockImplementationOnce(() => {
    throw new Error("Synthetic GPU failure");
  });
  expect(() => mountCopperStudy(host, canvas, context, onLost)).toThrow(
    "Synthetic GPU failure"
  );
  expect(host.firstChild).toBeNull();
  expect(mocks.disposeRenderer).toHaveBeenCalledOnce();
});
