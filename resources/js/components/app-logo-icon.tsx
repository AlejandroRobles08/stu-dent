import { SVGAttributes } from 'react';

/** Ícono de muela para la marca stu-dent. */
export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    return (
        <svg {...props} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path d="M7.5 2.5c-2.9 0-5 2.3-5 5.4 0 2.3.8 3.9 1.5 5.6.6 1.6.9 3.4 1.2 5.3.3 2 1 3.7 2.3 3.7 1.6 0 1.9-2.2 2.3-4.2.3-1.5.8-2.8 2.2-2.8s1.9 1.3 2.2 2.8c.4 2 .7 4.2 2.3 4.2 1.3 0 2-1.7 2.3-3.7.3-1.9.6-3.7 1.2-5.3.7-1.7 1.5-3.3 1.5-5.6 0-3.1-2.1-5.4-5-5.4-1.7 0-2.9.8-4.5.8s-2.8-.8-4.5-.8Z" />
        </svg>
    );
}
