package org.openeyes.pictures;

import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.File;
import java.io.IOException;
import javax.imageio.ImageIO;

/** A decoded RGBA picture whose longer side is at most the given size. */
public final class Picture {
    public final byte[] rgba;
    public final int width;
    public final int height;

    public Picture(File file, int max) throws IOException {
        BufferedImage in = ImageIO.read(file);
        if (in == null) throw new IOException("cannot decode " + file);
        double k = Math.min(1.0, (double) max / Math.max(in.getWidth(), in.getHeight()));
        width = (int) Math.round(in.getWidth() * k);
        height = (int) Math.round(in.getHeight() * k);
        BufferedImage b = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = b.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
        g.drawImage(in, 0, 0, width, height, null);
        g.dispose();
        int[] px = b.getRGB(0, 0, width, height, null, 0, width);
        rgba = new byte[px.length * 4];
        for (int i = 0; i < px.length; i++) {
            rgba[i * 4] = (byte) (px[i] >> 16);
            rgba[i * 4 + 1] = (byte) (px[i] >> 8);
            rgba[i * 4 + 2] = (byte) px[i];
            rgba[i * 4 + 3] = -1;
        }
    }
}
