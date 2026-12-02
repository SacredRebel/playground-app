import { motion } from 'framer-motion';
import { AvatarPreview } from './AvatarPreview';
import { AvatarCreationMethods } from './AvatarCreationMethods';
import { AvatarCustomization } from './AvatarCustomization';

export default function PortraitTools() {
  return (
    <section className="space-y-4" aria-labelledby="portrait-tools">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-8"
            >
              <h2 id="portrait-tools" className="text-2xl font-bold mb-2">Avatar Creation Studio</h2>
              <p className="text-muted-foreground">Customize a portrait for your profile.</p>
            </motion.div>

            {/* Avatar Creation Methods */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="mb-8"
            >
              <AvatarCreationMethods />
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Avatar Preview */}
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
                className="lg:col-span-1"
              >
                <AvatarPreview />
              </motion.div>

              {/* Avatar Customization */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
                className="lg:col-span-2"
              >
                <AvatarCustomization />
              </motion.div>
            </div>
    </section>
  );
}
